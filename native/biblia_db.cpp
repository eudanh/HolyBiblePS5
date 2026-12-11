#include "biblia_db.hpp"
#include "platform/ps5/system.hpp"
#include "sqlite3.h"

#include <algorithm>
#include <cerrno>
#include <cstdio>
#include <cstring>
#include <dirent.h>
#include <fcntl.h>
#include <sys/stat.h>
#include <unistd.h>

extern "C" void biblia_notify(const char* message);

namespace biblia {
namespace {

int descriptor_lstat(const char* path, struct stat* st) {
    if (!path || !st) return -1;
    int fd = open(path, O_RDONLY);
    if (fd < 0) return -1;
    int rc = fstat(fd, st);
    close(fd);
    return rc;
}

void patch_sqlite_vfs(const char* name) {
    sqlite3_vfs* vfs = sqlite3_vfs_find(name);
    if (vfs && vfs->xSetSystemCall) {
        (void)vfs->xSetSystemCall(vfs, "lstat",
                                  reinterpret_cast<sqlite3_syscall_ptr>(descriptor_lstat));
    }
}

sqlite3* open_via_memory_fallback(const std::string& path, int* out_err) {
    int fd = open(path.c_str(), O_RDONLY);
    if (fd < 0) {
        if (out_err) *out_err = errno;
        return nullptr;
    }
    struct stat st{};
    if (fstat(fd, &st) != 0 || st.st_size <= 0 || st.st_size > 256 * 1024 * 1024) {
        if (out_err) *out_err = errno;
        close(fd);
        return nullptr;
    }
    const sqlite3_int64 size = static_cast<sqlite3_int64>(st.st_size);
    auto* buf = static_cast<unsigned char*>(sqlite3_malloc64(static_cast<sqlite3_uint64>(size)));
    if (!buf) {
        if (out_err) *out_err = ENOMEM;
        close(fd);
        return nullptr;
    }
    sqlite3_int64 got = 0;
    while (got < size) {
        ssize_t n = read(fd, buf + got, static_cast<std::size_t>(size - got));
        if (n <= 0) {
            if (out_err) *out_err = errno;
            sqlite3_free(buf);
            close(fd);
            return nullptr;
        }
        got += n;
    }
    close(fd);

    sqlite3* db = nullptr;
    int rc = sqlite3_open_v2(":memory:", &db, SQLITE_OPEN_READWRITE | SQLITE_OPEN_MEMORY, "unix-none");
    if (rc != SQLITE_OK || !db) {
        if (out_err) *out_err = rc;
        if (db) sqlite3_close(db);
        sqlite3_free(buf);
        return nullptr;
    }
    rc = sqlite3_deserialize(db, "main", buf, size, size,
                             SQLITE_DESERIALIZE_FREEONCLOSE | SQLITE_DESERIALIZE_READONLY);
    if (rc != SQLITE_OK) {
        if (out_err) *out_err = rc;
        sqlite3_close(db);
        return nullptr;
    }
    return db;
}

struct DbHandle {
    sqlite3* db = nullptr;
    bool external = false;
    std::vector<TranslationInfo> translations;
};

std::vector<DbHandle> g_dbs;
std::vector<BookInfo> g_books;

std::string col_text(sqlite3_stmt* stmt, int idx) {
    const unsigned char* s = sqlite3_column_text(stmt, idx);
    return s ? reinterpret_cast<const char*>(s) : "";
}

bool ends_with_sqlite(const char* name) {
    const std::size_t n = std::strlen(name);
    if (n > 7 && std::strcmp(name + n - 7, ".sqlite") == 0) return true;
    if (n > 3 && std::strcmp(name + n - 3, ".db") == 0) return true;
    return false;
}

bool open_one_db(const std::string& path, bool external) {
    if (path.empty() || path[0] != '/') return false;
    int probe = open(path.c_str(), O_RDONLY);
    if (probe < 0) return false;
    close(probe);

    patch_sqlite_vfs("unix-none");
    patch_sqlite_vfs("unix");

    sqlite3* db = nullptr;
    int rc = sqlite3_open_v2(path.c_str(), &db, SQLITE_OPEN_READONLY, "unix-none");
    if (rc != SQLITE_OK) {
        if (db) sqlite3_close(db);
        db = nullptr;
        int mem_err = 0;
        db = open_via_memory_fallback(path, &mem_err);
        if (!db) {
            if (!external) {
                char msg[256];
                std::snprintf(msg, sizeof msg,
                              "BibliaPS5: erro ao abrir banco\n%s\nvfs_rc=%d mem_err=%d",
                              path.c_str(), rc, mem_err);
                biblia_notify(msg);
            }
            return false;
        }
    }

    DbHandle handle{};
    handle.db = db;
    handle.external = external;

    sqlite3_stmt* stmt = nullptr;
    if (sqlite3_prepare_v2(db,
            "SELECT code, name, short_name, license, language_code, language_name FROM translations ORDER BY sort_order, code",
            -1, &stmt, nullptr) == SQLITE_OK) {
        while (sqlite3_step(stmt) == SQLITE_ROW) {
            TranslationInfo info{};
            info.code = col_text(stmt, 0);
            info.name = col_text(stmt, 1);
            info.short_name = col_text(stmt, 2);
            info.license = col_text(stmt, 3);
            info.language_code = col_text(stmt, 4);
            info.language_name = col_text(stmt, 5);
            if (info.language_code.empty()) info.language_code = "pt";
            if (info.language_name.empty()) info.language_name = "Português";
            info.external = external;
            if (!info.code.empty()) handle.translations.push_back(std::move(info));
        }
        sqlite3_finalize(stmt);
    } else if (sqlite3_prepare_v2(db,
            "SELECT code, name, short_name, license FROM translations ORDER BY sort_order, code",
            -1, &stmt, nullptr) == SQLITE_OK) {
        while (sqlite3_step(stmt) == SQLITE_ROW) {
            TranslationInfo info{};
            info.code = col_text(stmt, 0);
            info.name = col_text(stmt, 1);
            info.short_name = col_text(stmt, 2);
            info.license = col_text(stmt, 3);
            info.external = external;
            if (!info.code.empty()) handle.translations.push_back(std::move(info));
        }
        sqlite3_finalize(stmt);
    }

    if (handle.translations.empty()) {
        sqlite3_close(db);
        return false;
    }

    if (g_books.empty()) {
        sqlite3_stmt* bstmt = nullptr;
        if (sqlite3_prepare_v2(db,
                "SELECT id, usfx, testament, name, abbr, aliases, chapters FROM books WHERE id >= 1 AND id <= 66 ORDER BY id",
                -1, &bstmt, nullptr) == SQLITE_OK) {
            while (sqlite3_step(bstmt) == SQLITE_ROW) {
                BookInfo b{};
                b.id = sqlite3_column_int(bstmt, 0);
                b.usfx = col_text(bstmt, 1);
                b.testament = col_text(bstmt, 2);
                b.name = col_text(bstmt, 3);
                b.abbr = col_text(bstmt, 4);
                b.aliases = col_text(bstmt, 5);
                b.chapters = sqlite3_column_int(bstmt, 6);
                g_books.push_back(std::move(b));
            }
            sqlite3_finalize(bstmt);
        }
    }

    hui::sys::log("[BIBLIA] opened db %s (%zu translations)", path.c_str(), handle.translations.size());
    g_dbs.push_back(std::move(handle));
    return true;
}

extern "C" int getdents(int fd, char* buf, int nbytes);

void scan_external_dir(const char* dir_path) {
    int fd = open(dir_path, O_RDONLY | O_DIRECTORY);
    if (fd < 0) return;
    alignas(8) char buf[4096];
    for (;;) {
        int n = getdents(fd, buf, static_cast<int>(sizeof buf));
        if (n <= 0) break;
        int offset = 0;
        while (offset + static_cast<int>(sizeof(std::uint32_t) + sizeof(std::uint16_t) + 2) <= n) {
            const auto* ent = reinterpret_cast<const struct dirent*>(buf + offset);
            if (ent->d_reclen == 0 || offset + ent->d_reclen > n) break;
            if (ent->d_fileno != 0 && ent->d_namlen > 0 && ent->d_name[0] != '.') {
                std::string name(ent->d_name, ent->d_namlen);
                if (ends_with_sqlite(name.c_str())) {
                    std::string full = std::string(dir_path) + "/" + name;
                    open_one_db(full, true);
                }
            }
            offset += ent->d_reclen;
        }
    }
    close(fd);
}

sqlite3* find_db_for_translation(const std::string& code) {
    for (const auto& h : g_dbs) {
        for (const auto& t : h.translations) {
            if (t.code == code) return h.db;
        }
    }
    return g_dbs.empty() ? nullptr : g_dbs.front().db;
}

std::string book_name_by_id(int book) {
    for (const auto& b : g_books) {
        if (b.id == book) return b.name;
    }
    return "";
}

} // namespace

bool db_open() {
    db_close();
    const char* candidates[] = {
        "/app0/biblia.sqlite",
        "/download0/biblia.sqlite",
    };
    bool opened_main = false;
    for (const char* path : candidates) {
        if (open_one_db(path, false)) {
            opened_main = true;
            break;
        }
    }
    // Modular external translations strictly inside the PS5 app sandbox (/download0 & /app0)
    scan_external_dir("/download0/traducoes");
    scan_external_dir("/app0/traducoes");
    if (!opened_main) {
        int e_app0 = 0;
        int fd = open("/app0/biblia.sqlite", O_RDONLY);
        if (fd < 0) e_app0 = errno; else close(fd);
        char msg[256];
        std::snprintf(msg, sizeof msg,
                      "BibliaPS5: banco biblia.sqlite nao abriu\n/app0 errno=%d", e_app0);
        biblia_notify(msg);
    }
    return opened_main || !g_dbs.empty();
}

void db_close() {
    for (auto& h : g_dbs) {
        if (h.db) sqlite3_close(h.db);
    }
    g_dbs.clear();
    g_books.clear();
}

std::vector<TranslationInfo> db_list_translations() {
    std::vector<TranslationInfo> out;
    for (const auto& h : g_dbs) {
        for (const auto& t : h.translations) {
            bool dup = false;
            for (const auto& existing : out) {
                if (existing.code == t.code) { dup = true; break; }
            }
            if (!dup) out.push_back(t);
        }
    }
    return out;
}

std::vector<BookInfo> db_list_books() {
    return g_books;
}

ChapterData db_get_chapter(const std::string& translation, int book, int chapter) {
    ChapterData out{};
    out.book = book;
    out.chapter = chapter;
    if (book < 1 || book > 66 || chapter < 1) return out;
    sqlite3* db = find_db_for_translation(translation);
    if (!db) return out;

    sqlite3_stmt* stmt = nullptr;
    if (sqlite3_prepare_v2(db,
            "SELECT verse, text FROM verses WHERE translation = ? AND book = ? AND chapter = ? ORDER BY verse",
            -1, &stmt, nullptr) == SQLITE_OK) {
        sqlite3_bind_text(stmt, 1, translation.c_str(), -1, SQLITE_TRANSIENT);
        sqlite3_bind_int(stmt, 2, book);
        sqlite3_bind_int(stmt, 3, chapter);
        while (sqlite3_step(stmt) == SQLITE_ROW) {
            VerseRow row{};
            row.verse = sqlite3_column_int(stmt, 0);
            row.text = col_text(stmt, 1);
            out.verses.push_back(std::move(row));
        }
        sqlite3_finalize(stmt);
    }

    if (sqlite3_prepare_v2(db,
            "SELECT verse, title FROM headings WHERE translation = ? AND book = ? AND chapter = ? ORDER BY verse",
            -1, &stmt, nullptr) == SQLITE_OK) {
        sqlite3_bind_text(stmt, 1, translation.c_str(), -1, SQLITE_TRANSIENT);
        sqlite3_bind_int(stmt, 2, book);
        sqlite3_bind_int(stmt, 3, chapter);
        while (sqlite3_step(stmt) == SQLITE_ROW) {
            HeadingRow row{};
            row.verse = sqlite3_column_int(stmt, 0);
            row.title = col_text(stmt, 1);
            out.headings.push_back(std::move(row));
        }
        sqlite3_finalize(stmt);
    }
    return out;
}

SearchResult db_search(const std::string& translation, const std::string& query_norm,
                       const std::string& filter, int limit, int offset) {
    SearchResult out{};
    if (query_norm.size() < 2) return out;
    sqlite3* db = find_db_for_translation(translation);
    if (!db) return out;

    const int capped = std::clamp(limit, 1, 120);
    const int safe_offset = std::max(0, offset);
    std::string book_clause = "AND book >= 1 AND book <= 66";
    if (filter == "at") book_clause = "AND book >= 1 AND book <= 39";
    else if (filter == "nt") book_clause = "AND book >= 40 AND book <= 66";
    else if (filter == "salmos") book_clause = "AND book = 19";
    else if (filter == "evangelhos") book_clause = "AND book >= 40 AND book <= 43";

    const std::string pattern = "%" + query_norm + "%";

    std::string count_sql = "SELECT COUNT(*) FROM verses WHERE translation = ? " + book_clause + " AND search_norm LIKE ?";
    sqlite3_stmt* stmt = nullptr;
    if (sqlite3_prepare_v2(db, count_sql.c_str(), -1, &stmt, nullptr) == SQLITE_OK) {
        sqlite3_bind_text(stmt, 1, translation.c_str(), -1, SQLITE_TRANSIENT);
        sqlite3_bind_text(stmt, 2, pattern.c_str(), -1, SQLITE_TRANSIENT);
        if (sqlite3_step(stmt) == SQLITE_ROW) {
            out.total = sqlite3_column_int(stmt, 0);
        }
        sqlite3_finalize(stmt);
    }

    std::string rows_sql =
        "SELECT book, chapter, verse, text FROM verses WHERE translation = ? " +
        book_clause + " AND search_norm LIKE ? ORDER BY book, chapter, verse LIMIT ? OFFSET ?";
    if (sqlite3_prepare_v2(db, rows_sql.c_str(), -1, &stmt, nullptr) == SQLITE_OK) {
        sqlite3_bind_text(stmt, 1, translation.c_str(), -1, SQLITE_TRANSIENT);
        sqlite3_bind_text(stmt, 2, pattern.c_str(), -1, SQLITE_TRANSIENT);
        sqlite3_bind_int(stmt, 3, capped);
        sqlite3_bind_int(stmt, 4, safe_offset);
        while (sqlite3_step(stmt) == SQLITE_ROW) {
            SearchHit h{};
            h.book = sqlite3_column_int(stmt, 0);
            h.book_name = book_name_by_id(h.book);
            h.chapter = sqlite3_column_int(stmt, 1);
            h.verse = sqlite3_column_int(stmt, 2);
            h.text = col_text(stmt, 3);
            out.hits.push_back(std::move(h));
        }
        sqlite3_finalize(stmt);
    }
    return out;
}

SearchHit db_get_verse(const std::string& translation, int book, int chapter, int verse) {
    SearchHit out{};
    if (book < 1 || book > 66 || chapter < 1 || verse < 1) return out;
    sqlite3* db = find_db_for_translation(translation);
    if (!db) return out;

    sqlite3_stmt* stmt = nullptr;
    if (sqlite3_prepare_v2(db,
            "SELECT text FROM verses WHERE translation = ? AND book = ? AND chapter = ? AND verse = ? LIMIT 1",
            -1, &stmt, nullptr) == SQLITE_OK) {
        sqlite3_bind_text(stmt, 1, translation.c_str(), -1, SQLITE_TRANSIENT);
        sqlite3_bind_int(stmt, 2, book);
        sqlite3_bind_int(stmt, 3, chapter);
        sqlite3_bind_int(stmt, 4, verse);
        if (sqlite3_step(stmt) == SQLITE_ROW) {
            out.book = book;
            out.book_name = book_name_by_id(book);
            out.chapter = chapter;
            out.verse = verse;
            out.text = col_text(stmt, 0);
        }
        sqlite3_finalize(stmt);
    }
    return out;
}

SearchHit db_get_random_verse(const std::string& translation, int seed) {
    SearchHit out{};
    sqlite3* db = find_db_for_translation(translation);
    if (!db) return out;

    // Pick automatically from inspiring Evangelical canonical books with clean TV length (45..210 chars).
    const char* where_clause =
        "WHERE translation = ? AND book IN (19,20,23,24,40,42,43,45,46,49,50,51,58,59,60,62) "
        "AND LENGTH(text) BETWEEN 45 AND 210";

    int total = 0;
    sqlite3_stmt* stmt = nullptr;
    std::string count_sql = std::string("SELECT COUNT(*) FROM verses ") + where_clause;
    if (sqlite3_prepare_v2(db, count_sql.c_str(), -1, &stmt, nullptr) == SQLITE_OK) {
        sqlite3_bind_text(stmt, 1, translation.c_str(), -1, SQLITE_TRANSIENT);
        if (sqlite3_step(stmt) == SQLITE_ROW) {
            total = sqlite3_column_int(stmt, 0);
        }
        sqlite3_finalize(stmt);
    }
    if (total <= 0) {
        return db_get_verse(translation, 19, 119, 105);
    }

    struct timespec ts_real{};
    struct timespec ts_mono{};
    clock_gettime(CLOCK_REALTIME, &ts_real);
    clock_gettime(CLOCK_MONOTONIC, &ts_mono);
    std::uint64_t h = static_cast<std::uint64_t>(ts_real.tv_sec) * 2654435761ULL ^
                      static_cast<std::uint64_t>(ts_real.tv_nsec) ^
                      static_cast<std::uint64_t>(ts_mono.tv_nsec) * 11400714819323198485ULL ^
                      static_cast<std::uint64_t>(static_cast<std::uint32_t>(seed)) * 0x9e3779b97f4a7c15ULL;
    h ^= h >> 30;
    h *= 0xbf58476d1ce4e5b9ULL;
    h ^= h >> 27;
    const int offset = static_cast<int>(h % static_cast<std::uint64_t>(total));

    std::string pick_sql = std::string("SELECT book, chapter, verse, text FROM verses ") +
                           where_clause + " LIMIT 1 OFFSET ?";
    if (sqlite3_prepare_v2(db, pick_sql.c_str(), -1, &stmt, nullptr) == SQLITE_OK) {
        sqlite3_bind_text(stmt, 1, translation.c_str(), -1, SQLITE_TRANSIENT);
        sqlite3_bind_int(stmt, 2, offset);
        if (sqlite3_step(stmt) == SQLITE_ROW) {
            out.book = sqlite3_column_int(stmt, 0);
            out.book_name = book_name_by_id(out.book);
            out.chapter = sqlite3_column_int(stmt, 1);
            out.verse = sqlite3_column_int(stmt, 2);
            out.text = col_text(stmt, 3);
        }
        sqlite3_finalize(stmt);
    }
    return out;
}

namespace {
bool write_all_file(const char* path, const std::string& json_text) {
    int fd = open(path, O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (fd < 0) return false;
    std::size_t written = 0;
    while (written < json_text.size()) {
        ssize_t n = 0;
        do {
            n = write(fd, json_text.data() + written, json_text.size() - written);
        } while (n < 0 && errno == EINTR);
        if (n <= 0) {
            close(fd);
            return false;
        }
        written += static_cast<std::size_t>(n);
    }
    (void)fsync(fd);
    close(fd);
    return true;
}

bool save_at_path(const char* final_path, const char* tmp_path, const std::string& json_text) {
    if (write_all_file(tmp_path, json_text)) {
        if (rename(tmp_path, final_path) == 0) return true;
        unlink(tmp_path);
    }
    // Fallback: direct overwrite when PS5 mount does not permit atomic rename over existing file.
    return write_all_file(final_path, json_text);
}
} // namespace

std::string store_load_state() {
    const char* path = "/download0/biblia_state.json";
    int fd = open(path, O_RDONLY);
    if (fd < 0) return "";
    std::string content;
    char buf[4096];
    for (;;) {
        ssize_t n = 0;
        do {
            n = read(fd, buf, sizeof buf);
        } while (n < 0 && errno == EINTR);
        if (n <= 0) break;
        if (content.size() + static_cast<std::size_t>(n) > 256 * 1024) break;
        content.append(buf, static_cast<std::size_t>(n));
    }
    close(fd);
    return content;
}

bool store_save_state(const std::string& json_text) {
    if (json_text.size() > 256 * 1024) return false;
    return save_at_path("/download0/biblia_state.json", "/download0/biblia_state.tmp", json_text);
}

} // namespace biblia
