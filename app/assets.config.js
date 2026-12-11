const EXTRA =
  // Portuguese + Western/Central/Eastern European Latin + Vietnamese + Turkish + Polish + Romanian + Czech + Nordic
  "áàâãäåāăąéèêëēĕėęěíìîïĩīĭįıóòôõöøōŏőúùûüũūŭůűųýÿŷçćĉċčñńņňśŝşšźżžłľĺļďđğĝġģĥħĵķŕŗřťţŧŵž" +
  "ÁÀÂÃÄÅĀĂĄÉÈÊËĒĔĖĘĚÍÌÎÏĨĪĬĮİÓÒÔÕÖØŌŎŐÚÙÛÜŨŪŬŮŰŲÝŸŶÇĆĈĊČÑŃŅŇŚŜŞŠŹŻŽŁĽĹĻĎĐĞĜĠĢĤĦĴĶŔŖŘŤŢŦŴŽ" +
  "ßæÆœŒðÐþÞ" +
  // Vietnamese precomposed vowels
  "ạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ" +
  "ẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴỶỸ" +
  // Cyrillic (Russian, Bulgarian, Serbian, Belarusian, Ukrainian, Kazakh)
  "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяЄІЇҐєіїґЂЈЉЊЋЏђјљњћџЎўӘҒҚҢӨҰҮҺәғқңөұүһ" +
  // Greek
  "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρςστυφχψωΆΈΉΊΌΎΏάέήίόύώϊϋΐΰ" +
  // Punctuation & superscripts
  "ªº°§–—‘’“”…·•«»„‚‹›⁰¹²³⁴⁵⁶⁷⁸⁹¡¿";

export default {
  fonts: {
    "NotoSerif-Regular": {
      sizes: [16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 42, 48, 64, 72],
      extraGlyphs: EXTRA,
    },
    "NotoSerif-Italic": {
      sizes: [18, 20, 22, 24, 26, 28, 30, 32],
      extraGlyphs: EXTRA,
    },
    "NotoSerif-Bold": {
      sizes: [18, 20, 22, 24, 26, 28, 32, 36, 44, 52],
      extraGlyphs: EXTRA,
    },
    "NotoSans-Regular": {
      sizes: [13, 14, 15, 16, 17, 18, 20, 22, 24],
      extraGlyphs: EXTRA,
    },
  },
};
