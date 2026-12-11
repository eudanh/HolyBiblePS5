// Holy Bible PS5 system language mapping. GPL-3.0-or-later.
#pragma once

namespace biblia {

// Maps PS5 SCE_SYSTEM_SERVICE_PARAM_ID_LANG values to supported app UI locales,
// falling back to English ("en") for any unsupported or unreadable language.
constexpr const char* system_language(int result, int value) {
    if (result != 0) return "en";
    switch (value) {
        case 7:   // Portuguese (Portugal)
        case 17:  // Portuguese (Brazil)
            return "pt-BR";
        case 3:   // Spanish (Spain)
        case 20:  // Spanish (Latin America)
            return "es";
        case 2:   // French (France)
        case 22:  // French (Canada)
            return "fr";
        case 4:   // German
            return "de";
        case 5:   // Italian
            return "it";
        default:
            return "en";
    }
}

} // namespace biblia
