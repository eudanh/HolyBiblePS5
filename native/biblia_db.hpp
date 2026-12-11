#pragma once
#include <string>
#include <vector>

namespace biblia {

struct TranslationInfo {
    std::string code;
    std::string name;
    std::string short_name;
    std::string license;
    std::string language_code = "pt";
    std::string language_name = "Português";
    bool external = false;
};

struct BookInfo {
    int id = 0;
    std::string usfx;
    std::string testament;
    std::string name;
    std::string abbr;
    std::string aliases;
    int chapters = 0;
};

struct VerseRow {
    int verse = 0;
    std::string text;
};

struct HeadingRow {
    int verse = 0;
    std::string title;
};

struct ChapterData {
    int book = 0;
    int chapter = 0;
    std::vector<HeadingRow> headings;
    std::vector<VerseRow> verses;
};

struct SearchHit {
    int book = 0;
    std::string book_name;
    int chapter = 0;
    int verse = 0;
    std::string text;
};

struct SearchResult {
    int total = 0;
    std::vector<SearchHit> hits;
};

bool db_open();
void db_close();

std::vector<TranslationInfo> db_list_translations();
std::vector<BookInfo> db_list_books();
ChapterData db_get_chapter(const std::string& translation, int book, int chapter);
SearchResult db_search(const std::string& translation, const std::string& query_norm,
                       const std::string& filter, int limit, int offset = 0);
SearchHit db_get_verse(const std::string& translation, int book, int chapter, int verse);
SearchHit db_get_random_verse(const std::string& translation, int seed);

std::string store_load_state();
bool store_save_state(const std::string& json_text);

} // namespace biblia
