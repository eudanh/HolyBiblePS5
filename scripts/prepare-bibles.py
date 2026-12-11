#!/usr/bin/env python3
"""Download and compile open/public-domain 66-book Portuguese Evangelical Bibles into data/biblia.sqlite."""
import json
import re
import sqlite3
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
SOURCES = DATA / "sources"
DB_PATH = DATA / "biblia.sqlite"

# Strict 66-book Evangelical Protestant canon (39 OT + 27 NT). No deuterocanonical books.
CANON_66 = [
    # Old Testament (1..39)
    (1, "GEN", "AT", "Gênesis", "Gn", "genesis,gen,gn"),
    (2, "EXO", "AT", "Êxodo", "Êx", "exodo,ex,exo"),
    (3, "LEV", "AT", "Levítico", "Lv", "levitico,lv,lev"),
    (4, "NUM", "AT", "Números", "Nm", "numeros,nm,num"),
    (5, "DEU", "AT", "Deuteronômio", "Dt", "deuteronomio,dt,deut"),
    (6, "JOS", "AT", "Josué", "Js", "josue,js,jos"),
    (7, "JDG", "AT", "Juízes", "Jz", "juizes,jz,jui"),
    (8, "RUT", "AT", "Rute", "Rt", "rute,rt,rut"),
    (9, "1SA", "AT", "1 Samuel", "1Sm", "1samuel,1sm,1sa,ism"),
    (10, "2SA", "AT", "2 Samuel", "2Sm", "2samuel,2sm,2sa,iism"),
    (11, "1KI", "AT", "1 Reis", "1Rs", "1reis,1rs,1ki,irs"),
    (12, "2KI", "AT", "2 Reis", "2Rs", "2reis,2rs,2ki,iirs"),
    (13, "1CH", "AT", "1 Crônicas", "1Cr", "1cronicas,1cr,1ch,icr"),
    (14, "2CH", "AT", "2 Crônicas", "2Cr", "2cronicas,2cr,2ch,iicr"),
    (15, "EZR", "AT", "Esdras", "Ed", "esdras,ed,esd"),
    (16, "NEH", "AT", "Neemias", "Ne", "neemias,ne,nee"),
    (17, "EST", "AT", "Ester", "Et", "ester,et,est"),
    (18, "JOB", "AT", "Jó", "Jó", "jo,job"),
    (19, "PSA", "AT", "Salmos", "Sl", "salmos,salmo,sl,ps,psa"),
    (20, "PRO", "AT", "Provérbios", "Pv", "proverbios,pv,pro"),
    (21, "ECC", "AT", "Eclesiastes", "Ec", "eclesiastes,ec,ecl"),
    (22, "SNG", "AT", "Cantares", "Ct", "cantares,canticos,ct,cnt,sng"),
    (23, "ISA", "AT", "Isaías", "Is", "isaias,is,isa"),
    (24, "JER", "AT", "Jeremias", "Jr", "jeremias,jr,jer"),
    (25, "LAM", "AT", "Lamentações", "Lm", "lamentacoes,lm,lam"),
    (26, "EZK", "AT", "Ezequiel", "Ez", "ezequiel,ez,ezk"),
    (27, "DAN", "AT", "Daniel", "Dn", "daniel,dn,dan"),
    (28, "HOS", "AT", "Oséias", "Os", "oseias,os,hos"),
    (29, "JOL", "AT", "Joel", "Jl", "joel,jl,jol"),
    (30, "AMO", "AT", "Amós", "Am", "amos,am,amo"),
    (31, "OBA", "AT", "Obadias", "Ob", "obadias,ob,oba"),
    (32, "JON", "AT", "Jonas", "Jn", "jonas,jn,jon"),
    (33, "MIC", "AT", "Miquéias", "Mq", "miqueias,mq,mic"),
    (34, "NAM", "AT", "Naum", "Na", "naum,na,nam"),
    (35, "HAB", "AT", "Habacuque", "Hc", "habacuque,hc,hab"),
    (36, "ZEP", "AT", "Sofonias", "Sf", "sofonias,sf,sof"),
    (37, "HAG", "AT", "Ageu", "Ag", "ageu,ag,hag"),
    (38, "ZEC", "AT", "Zacarias", "Zc", "zacarias,zc,zac"),
    (39, "MAL", "AT", "Malaquias", "Ml", "malaquias,ml,mal"),
    # New Testament (40..66)
    (40, "MAT", "NT", "Mateus", "Mt", "mateus,mt,mat"),
    (41, "MRK", "NT", "Marcos", "Mc", "marcos,mc,mrk"),
    (42, "LUK", "NT", "Lucas", "Lc", "lucas,lc,luk"),
    (43, "JHN", "NT", "João", "Jo", "joao,jo,jhn"),
    (44, "ACT", "NT", "Atos", "At", "atos,at,act"),
    (45, "ROM", "NT", "Romanos", "Rm", "romanos,rm,rom"),
    (46, "1CO", "NT", "1 Coríntios", "1Co", "1corintios,1co,ico"),
    (47, "2CO", "NT", "2 Coríntios", "2Co", "2corintios,2co,iico"),
    (48, "GAL", "NT", "Gálatas", "Gl", "galatas,gl,gal"),
    (49, "EPH", "NT", "Efésios", "Ef", "efesios,ef,eph"),
    (50, "PHP", "NT", "Filipenses", "Fp", "filipenses,fp,fl,php"),
    (51, "COL", "NT", "Colossenses", "Cl", "colossenses,cl,col"),
    (52, "1TH", "NT", "1 Tessalonicenses", "1Ts", "1tessalonicenses,1ts,1th,its"),
    (53, "2TH", "NT", "2 Tessalonicenses", "2Ts", "2tessalonicenses,2ts,2th,iits"),
    (54, "1TI", "NT", "1 Timóteo", "1Tm", "1timoteo,1tm,1ti,itm"),
    (55, "2TI", "NT", "2 Timóteo", "2Tm", "2timoteo,2tm,2ti,iitm"),
    (56, "TIT", "NT", "Tito", "Tt", "tito,tt,tit"),
    (57, "PHM", "NT", "Filemom", "Fm", "filemom,filemon,fm,phm"),
    (58, "HEB", "NT", "Hebreus", "Hb", "hebreus,hb,heb"),
    (59, "JAS", "NT", "Tiago", "Tg", "tiago,tg,jas"),
    (60, "1PE", "NT", "1 Pedro", "1Pe", "1pedro,1pe,ipe"),
    (61, "2PE", "NT", "2 Pedro", "2Pe", "2pedro,2pe,iipe"),
    (62, "1JN", "NT", "1 João", "1Jo", "1joao,1jo,1jn,ijo"),
    (63, "2JN", "NT", "2 João", "2Jo", "2joao,2jo,2jn,iijo"),
    (64, "3JN", "NT", "3 João", "3Jo", "3joao,3jo,3jn,iiijo"),
    (65, "JUD", "NT", "Judas", "Jd", "judas,jd,jud"),
    (66, "REV", "NT", "Apocalipse", "Ap", "apocalipse,ap,rev"),
]

USFX_TO_BOOK = {code: num for num, code, *_ in CANON_66}

GH_RAW = "https://raw.githubusercontent.com/thiagobodruk/bible/master/json"

TRANSLATIONS = [
    # --- Português (13 versões evangélicas, estritamente 66 livros) ---
    {"code": "NVI", "name": "Nova Versão Internacional", "short_name": "NVI", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_nvi.json", "file_name": "pt_nvi.json"},
    {"code": "ACF", "name": "Almeida Corrigida Fiel", "short_name": "Almeida ACF", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_acf.json", "file_name": "pt_acf.json"},
    {"code": "ARA", "name": "Almeida Revista e Atualizada", "short_name": "Almeida ARA", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_ara.json", "file_name": "pt_ara.json"},
    {"code": "ARC", "name": "Almeida Revista e Corrigida", "short_name": "Almeida ARC", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_arc.json", "file_name": "pt_arc.json"},
    {"code": "NAA", "name": "Nova Almeida Atualizada", "short_name": "Nova Almeida NAA", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_naa.json", "file_name": "pt_naa.json"},
    {"code": "A21", "name": "Almeida Século 21", "short_name": "Almeida Séc. 21", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_a21.json", "file_name": "pt_a21.json"},
    {"code": "AA", "name": "Almeida Revisada (AA)", "short_name": "Almeida AA", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_aa.json", "file_name": "pt_aa.json"},
    {"code": "NTLH", "name": "Nova Tradução na Linguagem de Hoje", "short_name": "NTLH", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_ntlh.json", "file_name": "pt_ntlh.json"},
    {"code": "VFL", "name": "Versão Fácil de Ler", "short_name": "Fácil de Ler (VFL)", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_vfl.json", "file_name": "pt_vfl.json"},
    {"code": "NVT", "name": "Nova Versão Transformadora", "short_name": "NVT", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_nvt.json", "file_name": "pt_nvt.json"},
    {"code": "KJA", "name": "King James Atualizada", "short_name": "King James KJA", "lang": "pt", "lang_name": "Português", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pt_kja.json", "file_name": "pt_kja.json"},
    {"code": "BLIVRE", "name": "Bíblia Livre (Almeida)", "short_name": "Bíblia Livre", "lang": "pt", "lang_name": "Português", "license": "", "kind": "usfx_zip", "url": "https://ebible.org/Scriptures/porbr2018_usfx.zip", "file_name": "porbr2018_usfx.zip"},
    {"code": "ONBV", "name": "Nova Bíblia Viva", "short_name": "Nova Bíblia Viva", "lang": "pt", "lang_name": "Português", "license": "", "kind": "usfx_zip", "url": "https://ebible.org/Scriptures/poronbv_usfx.zip", "file_name": "poronbv_usfx.zip"},

    # --- English (7 Evangelical 66-book versions) ---
    {"code": "EN_NIV", "name": "New International Version (NIV)", "short_name": "NIV", "lang": "en", "lang_name": "English", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/en_niv.json", "file_name": "en_niv.json"},
    {"code": "EN_ESV", "name": "English Standard Version (ESV)", "short_name": "ESV", "lang": "en", "lang_name": "English", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/en_esv.json", "file_name": "en_esv.json"},
    {"code": "EN_KJV", "name": "King James Version (KJV)", "short_name": "KJV", "lang": "en", "lang_name": "English", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/en_kjv.json", "file_name": "en_kjv.json"},
    {"code": "EN_NKJV", "name": "New King James Version (NKJV)", "short_name": "NKJV", "lang": "en", "lang_name": "English", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/en_nkjv.json", "file_name": "en_nkjv.json"},
    {"code": "EN_NASB", "name": "New American Standard Bible (NASB)", "short_name": "NASB", "lang": "en", "lang_name": "English", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/en_nasb.json", "file_name": "en_nasb.json"},
    {"code": "EN_NLT", "name": "New Living Translation (NLT)", "short_name": "NLT", "lang": "en", "lang_name": "English", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/en_nlt.json", "file_name": "en_nlt.json"},
    {"code": "EN_CSB", "name": "Christian Standard Bible (CSB)", "short_name": "CSB", "lang": "en", "lang_name": "English", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/en_csb.json", "file_name": "en_csb.json"},

    # --- All other Latin, Cyrillic & Greek 66-book Evangelical languages ---
    {"code": "ES_RVR60", "name": "Reina-Valera 1960", "short_name": "Reina-Valera 1960", "lang": "es", "lang_name": "Español", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/es_rvr1960.json", "file_name": "es_rvr1960.json"},
    {"code": "FR_APEE", "name": "Bible Française (APEE)", "short_name": "Français APEE", "lang": "fr", "lang_name": "Français", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/fr_apee.json", "file_name": "fr_apee.json"},
    {"code": "DE_SCH51", "name": "Schlachter 1951", "short_name": "Schlachter 1951", "lang": "de", "lang_name": "Deutsch", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/de_sch1951.json", "file_name": "de_sch1951.json"},
    {"code": "IT_IRB", "name": "Bibbia Italiana (IRB)", "short_name": "Italiano IRB", "lang": "it", "lang_name": "Italiano", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/it_irb20.json", "file_name": "it_irb20.json"},
    {"code": "NL_1939", "name": "Nederlandse Bijbel (1939)", "short_name": "Nederlands 1939", "lang": "nl", "lang_name": "Nederlands", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/nl_nld1939.json", "file_name": "nl_nld1939.json"},
    {"code": "PL_UBG", "name": "Uwspółcześniona Biblia Gdańska", "short_name": "Polski UBG", "lang": "pl", "lang_name": "Polski", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/pl_ubg.json", "file_name": "pl_ubg.json"},
    {"code": "RO_VDC", "name": "Biblia Cornilescu (VDC)", "short_name": "Română VDC", "lang": "ro", "lang_name": "Română", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/ro_vdc.json", "file_name": "ro_vdc.json"},
    {"code": "SV_SFB15", "name": "Svenska Folkbibeln 2015", "short_name": "Svenska SFB15", "lang": "sv", "lang_name": "Svenska", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/sv_sfb15.json", "file_name": "sv_sfb15.json"},
    {"code": "NB_2011", "name": "Norsk Bibel 2011", "short_name": "Norsk 2011", "lang": "nb", "lang_name": "Norsk", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/nb_bibel2011.json", "file_name": "nb_bibel2011.json"},
    {"code": "FI_FB38", "name": "Raamattu 1938", "short_name": "Suomi 1938", "lang": "fi", "lang_name": "Suomi", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/fi_fb38.json", "file_name": "fi_fb38.json"},
    {"code": "CS_BKR", "name": "Bible Kralická", "short_name": "Čeština BKR", "lang": "cs", "lang_name": "Čeština", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/cs_bkr.json", "file_name": "cs_bkr.json"},
    {"code": "HU_KAROLI", "name": "Károli Biblia", "short_name": "Magyar Károli", "lang": "hu", "lang_name": "Magyar", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/hu_hunk.json", "file_name": "hu_hunk.json"},
    {"code": "TR_YTC", "name": "Kutsal Kitap (YTC)", "short_name": "Türkçe YTC", "lang": "tr", "lang_name": "Türkçe", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/tr_ytc.json", "file_name": "tr_ytc.json"},
    {"code": "ID_TSI", "name": "Alkitab Indonesia (TSI)", "short_name": "Indonesia TSI", "lang": "id", "lang_name": "Indonesia", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/id_tsi.json", "file_name": "id_tsi.json"},
    {"code": "MS_TMVR", "name": "Alkitab Melayu (TMVR)", "short_name": "Melayu TMVR", "lang": "ms", "lang_name": "Bahasa Melayu", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/ms_tmvr.json", "file_name": "ms_tmvr.json"},
    {"code": "TL_ABTAG", "name": "Ang Biblia (Tagalog)", "short_name": "Tagalog", "lang": "tl", "lang_name": "Tagalog", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/tl_abtag.json", "file_name": "tl_abtag.json"},
    {"code": "VI_VIE", "name": "Kinh Thánh Tiếng Việt", "short_name": "Tiếng Việt", "lang": "vi", "lang_name": "Tiếng Việt", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/vi_vie.json", "file_name": "vi_vie.json"},
    {"code": "SW_SRUV", "name": "Biblia Kiswahili", "short_name": "Kiswahili", "lang": "sw", "lang_name": "Kiswahili", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/sw_sruv.json", "file_name": "sw_sruv.json"},
    {"code": "AF_1953", "name": "Afrikaans 1953", "short_name": "Afrikaans 1953", "lang": "af", "lang_name": "Afrikaans", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/af_afr53.json", "file_name": "af_afr53.json"},
    {"code": "CA_BCI", "name": "Bíblia Catalana", "short_name": "Català BCI", "lang": "ca", "lang_name": "Català", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/ca_bci.json", "file_name": "ca_bci.json"},
    {"code": "EU_BHNT", "name": "Biblia Euskara", "short_name": "Euskara", "lang": "eu", "lang_name": "Euskara", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/eu_bhnt.json", "file_name": "eu_bhnt.json"},
    {"code": "SQ_ALBB", "name": "Bibla Shqip", "short_name": "Shqip", "lang": "sq", "lang_name": "Shqip", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/sq_albb.json", "file_name": "sq_albb.json"},
    {"code": "LV_LG8", "name": "Bībele Latviešu", "short_name": "Latviešu", "lang": "lv", "lang_name": "Latviešu", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/lv_lg8.json", "file_name": "lv_lg8.json"},
    {"code": "HT_BSA", "name": "Bib Kreyòl Ayisyen", "short_name": "Kreyòl Ayisyen", "lang": "ht", "lang_name": "Kreyòl Ayisyen", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/ht_bsa.json", "file_name": "ht_bsa.json"},
    {"code": "EO_ESP", "name": "Sankta Biblio (Esperanto)", "short_name": "Esperanto", "lang": "eo", "lang_name": "Esperanto", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/eo_esp.json", "file_name": "eo_esp.json"},
    {"code": "GD_ABG", "name": "Am Bìoball (Gàidhlig)", "short_name": "Gàidhlig", "lang": "gd", "lang_name": "Gàidhlig", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/gd_abg1992.json", "file_name": "gd_abg1992.json"},
    {"code": "MI_MRI", "name": "Te Paipera Tapu (Māori)", "short_name": "Māori", "lang": "mi", "lang_name": "Māori", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/mi_mri2012.json", "file_name": "mi_mri2012.json"},
    {"code": "YO_OYCB", "name": "Bíbélì Mímọ́ (Yorùbá)", "short_name": "Yorùbá", "lang": "yo", "lang_name": "Yorùbá", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/yo_oycb.json", "file_name": "yo_oycb.json"},
    {"code": "HA_BSRK", "name": "Littafi Mai Tsarki (Hausa)", "short_name": "Hausa", "lang": "ha", "lang_name": "Hausa", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/ha_bsrk.json", "file_name": "ha_bsrk.json"},
    {"code": "IG_BIUO", "name": "Baịbụl Nsọ (Igbo)", "short_name": "Igbo", "lang": "ig", "lang_name": "Igbo", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/ig_biuo.json", "file_name": "ig_biuo.json"},
    {"code": "LG_OLCB", "name": "Baibuli (Luganda)", "short_name": "Luganda", "lang": "lg", "lang_name": "Luganda", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/lg_olcb.json", "file_name": "lg_olcb.json"},
    {"code": "LN_SMNB", "name": "Biblia (Lingála)", "short_name": "Lingála", "lang": "ln", "lang_name": "Lingála", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/ln_smnb.json", "file_name": "ln_smnb.json"},
    {"code": "CEB_OAPD", "name": "Ang Biblia (Cebuano)", "short_name": "Cebuano", "lang": "ceb", "lang_name": "Cebuano", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/ceb_oapd.json", "file_name": "ceb_oapd.json"},
    {"code": "SN_BDRSC", "name": "Bhaibheri (Shona)", "short_name": "Shona", "lang": "sn", "lang_name": "Shona", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/sn_bdrsc.json", "file_name": "sn_bdrsc.json"},
    {"code": "OM_ONOCV", "name": "Macaafa Qulqulluu (Oromo)", "short_name": "Oromo", "lang": "om", "lang_name": "Oromo", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/om_onocv.json", "file_name": "om_onocv.json"},
    {"code": "RN_OBKC", "name": "Bibiliya (Kirundi)", "short_name": "Kirundi", "lang": "rn", "lang_name": "Kirundi", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/rn_obkc.json", "file_name": "rn_obkc.json"},
    {"code": "NY_TCCL", "name": "Buku Lopatulika (Chichewa)", "short_name": "Chichewa", "lang": "ny", "lang_name": "Chichewa", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/ny_tccl.json", "file_name": "ny_tccl.json"},
    {"code": "TO_RWV", "name": "Tohi Tapu (Tongan)", "short_name": "Tongan", "lang": "to", "lang_name": "Tongan", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/to_rwv.json", "file_name": "to_rwv.json"},
    {"code": "RU_SYNOD", "name": "Синодальный перевод", "short_name": "Русский", "lang": "ru", "lang_name": "Русский", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/ru_synod.json", "file_name": "ru_synod.json"},
    {"code": "BG_VBG", "name": "Българска Библия", "short_name": "Български", "lang": "bg", "lang_name": "Български", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/bg_vbg.json", "file_name": "bg_vbg.json"},
    {"code": "SR_DK", "name": "Српска Библија", "short_name": "Српски", "lang": "sr", "lang_name": "Српски", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/sr_dk.json", "file_name": "sr_dk.json"},
    {"code": "BE_BBL", "name": "Беларуская Біблія", "short_name": "Беларуская", "lang": "be", "lang_name": "Беларуская", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/be_bbl.json", "file_name": "be_bbl.json"},
    {"code": "KK_QAZBI", "name": "Қазақша Киелі Кітап", "short_name": "Қазақша", "lang": "kk", "lang_name": "Қазақша", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/kk_qazbi.json", "file_name": "kk_qazbi.json"},
    {"code": "EL_FPB", "name": "Ελληνική Βίβλος", "short_name": "Ελληνικά", "lang": "el", "lang_name": "Ελληνικά", "license": "", "kind": "gh_json", "url": f"{GH_RAW}/el_fpb.json", "file_name": "el_fpb.json"},
]


def normalize_search(text: str) -> str:
    nfd = unicodedata.normalize("NFD", text.lower())
    stripped = "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn")
    return re.sub(r"\s+", " ", stripped).strip()


def clean_ws(text: str) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r"\s+([,.;:!?])", r"\1", text)
    return text


def download_source(url: str, dest: Path) -> Path:
    SOURCES.mkdir(parents=True, exist_ok=True)
    if dest.is_file() and dest.stat().st_size > 10000:
        return dest
    print(f"Downloading {url} -> {dest.name}...")
    req = urllib.request.Request(url, headers={"User-Agent": "BibliaPS5-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=120) as resp, dest.open("wb") as out:
        out.write(resp.read())
    return dest


def parse_usfx_zip(zip_path: Path):
    """Parse USFX XML from an eBible.org zip, strictly keeping the 66 Evangelical books."""
    with zipfile.ZipFile(zip_path) as zf:
        xml_names = [n for n in zf.namelist() if n.endswith("_usfx.xml") or n.endswith(".xml")]
        xml_name = next((n for n in xml_names if "usfx" in n.lower()), xml_names[0])
        xml_bytes = zf.read(xml_name)

    root = ET.fromstring(xml_bytes)

    verses = {}  # (book, ch, vs) -> list[str]
    headings = {}  # (book, ch, vs) -> str

    SKIP_TAGS = {"f", "fe", "x", "fr", "ft", "fq", "fqa", "fk", "fl", "fp", "fv", "xo", "xt", "rq", "fig", "rem", "id", "ide", "h", "toc"}
    HEADING_TAGS = {"s", "s1", "s2", "s3", "d", "ms", "ms1"}

    for book_el in root.findall("book"):
        book_id = (book_el.attrib.get("id") or "").upper()
        if book_id not in USFX_TO_BOOK:
            continue
        book_num = USFX_TO_BOOK[book_id]
        cur_ch = 0
        cur_vs = 0
        pending_heading = ""

        def append_text(s: str):
            nonlocal cur_ch, cur_vs
            if not s or cur_ch <= 0 or cur_vs <= 0:
                return
            verses.setdefault((book_num, cur_ch, cur_vs), []).append(s)

        def collect_plain(el) -> str:
            parts = []
            if el.text:
                parts.append(el.text)
            for child in el:
                if child.tag in SKIP_TAGS:
                    if child.tail:
                        parts.append(child.tail)
                    continue
                parts.append(collect_plain(child))
                if child.tail:
                    parts.append(child.tail)
            return "".join(parts)

        def walk(el):
            nonlocal cur_ch, cur_vs, pending_heading
            tag = el.tag

            if tag in SKIP_TAGS:
                return

            if tag == "c":
                cid = el.attrib.get("id", "")
                m = re.match(r"(\d+)", cid)
                if m:
                    cur_ch = int(m.group(1))
                    cur_vs = 0
                return

            if tag == "v":
                vid = el.attrib.get("id", "")
                m = re.match(r"(\d+)", vid)
                if m:
                    cur_vs = int(m.group(1))
                    if pending_heading and cur_ch > 0:
                        headings.setdefault((book_num, cur_ch, cur_vs), pending_heading)
                        pending_heading = ""
                return

            if tag == "ve":
                cur_vs = 0
                return

            # Section headings or psalm descriptions (<p sfm="s1"> or <p style="s1"> or <s ...> or <d ...>)
            sfm = el.attrib.get("sfm", "") or el.attrib.get("style", "")
            if tag in HEADING_TAGS or (tag in ("p", "q") and sfm in HEADING_TAGS):
                h_txt = clean_ws(collect_plain(el))
                if h_txt and len(h_txt) <= 140:
                    if pending_heading:
                        pending_heading = f"{pending_heading} · {h_txt}"
                    else:
                        pending_heading = h_txt
                return

            # Normal paragraph/poetry/inline element
            if el.text:
                append_text(el.text)
            for child in el:
                walk(child)
                if child.tail:
                    append_text(child.tail)
            if tag in ("p", "q", "q1", "q2", "q3", "li", "m", "mi", "pi"):
                append_text(" ")

        walk(book_el)

    final_verses = {}
    for key, parts in verses.items():
        txt = clean_ws("".join(parts))
        if txt:
            final_verses[key] = txt

    return final_verses, headings


def parse_github_json(json_path: Path):
    """Parse thiagobodruk/bible JSON format, strictly keeping the 66 Evangelical books."""
    raw = json.loads(json_path.read_text(encoding="utf-8-sig"))
    if not isinstance(raw, list) or len(raw) != 66:
        raise RuntimeError(f"{json_path.name}: expected 66 canonical books, got {len(raw) if isinstance(raw, list) else 'invalid'}")
    verses = {}
    for book_idx, book_obj in enumerate(raw, start=1):
        chapters = book_obj.get("chapters", [])
        for ch_idx, ch_verses in enumerate(chapters, start=1):
            for vs_idx, txt in enumerate(ch_verses, start=1):
                if isinstance(txt, str):
                    cleaned = clean_ws(txt)
                    if cleaned:
                        verses[(book_idx, ch_idx, vs_idx)] = cleaned
    return verses, {}


def build_db():
    DATA.mkdir(parents=True, exist_ok=True)
    if DB_PATH.exists():
        DB_PATH.unlink()

    conn = sqlite3.connect(str(DB_PATH))
    cur = conn.cursor()
    cur.executescript(
        """
        PRAGMA page_size = 4096;
        PRAGMA journal_mode = OFF;
        PRAGMA synchronous = OFF;

        CREATE TABLE translations (
            code TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            short_name TEXT NOT NULL,
            license TEXT NOT NULL,
            language_code TEXT NOT NULL DEFAULT 'pt',
            language_name TEXT NOT NULL DEFAULT 'Português',
            sort_order INTEGER NOT NULL
        );

        CREATE TABLE books (
            id INTEGER PRIMARY KEY,
            usfx TEXT NOT NULL,
            testament TEXT NOT NULL,
            name TEXT NOT NULL,
            abbr TEXT NOT NULL,
            aliases TEXT NOT NULL,
            chapters INTEGER NOT NULL
        );

        CREATE TABLE verses (
            translation TEXT NOT NULL,
            book INTEGER NOT NULL,
            chapter INTEGER NOT NULL,
            verse INTEGER NOT NULL,
            text TEXT NOT NULL,
            search_norm TEXT NOT NULL,
            PRIMARY KEY (translation, book, chapter, verse)
        );

        CREATE TABLE headings (
            translation TEXT NOT NULL,
            book INTEGER NOT NULL,
            chapter INTEGER NOT NULL,
            verse INTEGER NOT NULL,
            title TEXT NOT NULL,
            PRIMARY KEY (translation, book, chapter, verse)
        );

        CREATE INDEX idx_verses_trans_book_ch ON verses (translation, book, chapter);
        """
    )

    chapter_counts = {num: 0 for num, *_ in CANON_66}

    loaded_count = 0
    for order, tr in enumerate(TRANSLATIONS):
        try:
            src_path = download_source(tr["url"], SOURCES / tr["file_name"])
            if tr["kind"] == "gh_json":
                vmap, hmap = parse_github_json(src_path)
            else:
                vmap, hmap = parse_usfx_zip(src_path)
            books_present = sorted({k[0] for k in vmap.keys()})
            if len(books_present) != 66:
                print(f"SKIP {tr['code']}: expected 66 canonical books, got {len(books_present)}")
                continue
        except Exception as exc:
            print(f"SKIP {tr['code']}: {exc}")
            continue

        cur.execute(
            "INSERT INTO translations (code, name, short_name, license, language_code, language_name, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (tr["code"], tr["name"], tr["short_name"], tr["license"], tr["lang"], tr["lang_name"], loaded_count),
        )
        loaded_count += 1

        v_rows = []
        for (b, c, v), txt in sorted(vmap.items()):
            if c > chapter_counts[b]:
                chapter_counts[b] = c
            v_rows.append((tr["code"], b, c, v, txt, normalize_search(txt)))
        cur.executemany(
            "INSERT INTO verses (translation, book, chapter, verse, text, search_norm) VALUES (?, ?, ?, ?, ?, ?)",
            v_rows,
        )

        h_rows = [(tr["code"], b, c, v, title) for (b, c, v), title in sorted(hmap.items())]
        cur.executemany(
            "INSERT INTO headings (translation, book, chapter, verse, title) VALUES (?, ?, ?, ?, ?)",
            h_rows,
        )

        ps23_1 = vmap.get((19, 23, 1), "(missing)")
        jo3_16 = vmap.get((43, 3, 16), "(missing)")
        print(f"[{tr['code']}] 66 livros | {len(v_rows)} versículos | {len(h_rows)} subtítulos")
        print(f"   Sl 23:1 -> {ps23_1}")
        print(f"   Jo 3:16 -> {jo3_16}")

    for num, usfx, test, name, abbr, aliases in CANON_66:
        cur.execute(
            "INSERT INTO books (id, usfx, testament, name, abbr, aliases, chapters) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (num, usfx, test, name, abbr, aliases, chapter_counts[num]),
        )

    conn.commit()
    cur.execute("VACUUM")
    conn.close()
    size_mb = DB_PATH.stat().st_size / (1024 * 1024)
    print(f"Database ready: {DB_PATH} ({size_mb:.2f} MiB)")


if __name__ == "__main__":
    build_db()
