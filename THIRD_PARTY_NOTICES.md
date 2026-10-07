# Third-Party Notices

This app bundles third-party dictionary data and Mandarin audio. Their license terms
follow verbatim where required.

## CC-CEDICT

The dictionary data in `public/fullDict.json` is derived from CC-CEDICT
(https://www.mdbg.net/chinese/dictionary?page=cc-cedict), distributed under the
Creative Commons Attribution-ShareAlike 4.0 International License
(https://creativecommons.org/licenses/by-sa/4.0/).

Attribution: "CC-CEDICT — https://www.mdbg.net/chinese/dictionary?page=cc-cedict"

Derived works (this file and any modified redistribution of the dictionary
data) are shared under the same CC BY-SA 4.0 license.

## Unicode Unihan Database

The character reading and frequency data in `public/fullDict.json` is derived
from the Unicode Character Database, Unihan files
(https://www.unicode.org/Public/UCD/latest/ucd/), Copyright © 1991-2026
Unicode, Inc. All rights reserved. Distributed under the Unicode License v3.

The full license text:

COPYRIGHT AND PERMISSION NOTICE

Copyright © 1991-2026 Unicode, Inc. All rights reserved.
Distributed under the Terms of Use in https://www.unicode.org/copyright.html.

Permission is hereby granted, free of charge, to any person obtaining a copy
of the Unicode data files and any associated documentation (the "Data Files")
or Unicode software and any associated documentation (the "Software") to deal
in the Data Files or Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, and/or sell copies
of the Data Files or Software, and to permit persons to whom the Data Files or
Software are furnished to do so, provided that either (a) this copyright and
permission notice appear with all copies of the Data Files or Software, or
(b) this copyright and permission notice appear in associated Documentation.

THE DATA FILES AND SOFTWARE ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY
KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF
THIRD PARTY RIGHTS. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR HOLDERS INCLUDED
IN THIS NOTICE BE LIABLE FOR ANY CLAIM, OR ANY SPECIAL INDIRECT OR
CONSEQUENTIAL DAMAGES, OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE,
DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE
OF THE DATA FILES OR SOFTWARE.

Except as contained in this notice, the name of a copyright holder shall not
be used in advertising or otherwise to promote the sale, use or other dealings
in these Data Files or Software without prior written authorization of the
copyright holder.

## Mandarin pronunciation clips

The MP3 files in `public/audio/mandarin/` are unmodified female-voice clips from
[CEDICT TTS](https://github.com/cjhoward/cedict-tts), Christopher J. Howard,
revision `0155512096a645dd0cfbd88f8d135648c7beb286`.
[Upstream's audio license](https://github.com/cjhoward/cedict-tts/blob/0155512096a645dd0cfbd88f8d135648c7beb286/README.md#licenses)
is [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).

Upstream generated these recordings with Baidu Speech. No live Baidu service or
API credentials are used by this app. Original URLs and checksums are listed in
`public/audio/mandarin/SOURCES.json`. Application code and dictionary licenses
do not override this separate audio license.

## Pinyin teaching-part pronunciation clips

`public/audio/parts/F1.mp3` through `F37.mp3` are adapted from the audio files in
the **Manual of Mandarin Phonetic Symbols (國語注音符號手冊)**, Ministry of
Education, R.O.C. (Taiwan), 2017.

Source: [official handbook and audio licensing](https://language.moe.gov.tw/001/Upload/files/SITE_CONTENT/M0001/deploy/index.html),
[official symbol and audio table](https://language.moe.gov.tw/001/Upload/files/site_content/M0001/juyin/html_ch/index.html).
The official homepage separately licenses the related audio files under
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
The handbook's separate BY-ND license does not replace this explicit audio license.

Changes: the full WAV recordings were converted to 96 kbit/s mono MP3, without
trimming. These are source-symbol teaching pronunciations; consonant recordings
are not presented as proof of isolated consonant sound values.

The other 28 MP3 files in `public/audio/parts/` are unmodified female-voice
recordings from [CEDICT TTS](https://github.com/cjhoward/cedict-tts), Christopher
J. Howard, revision `0155512096a645dd0cfbd88f8d135648c7beb286`.
[Upstream explicitly licenses these MP3 files](https://github.com/cjhoward/cedict-tts/blob/0155512096a645dd0cfbd88f8d135648c7beb286/README.md#licenses)
under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).
They were synthesized with Baidu Speech by the upstream author; this app uses
local files and makes no live service requests. Contextual examples are labeled
as complete syllable readings, rather than isolated phonemes.

Per-file original URLs, symbol mappings, licenses, changes, durations, sizes,
and original/output SHA-256 checksums are in `public/audio/parts/SOURCES.json`.
These audio licenses remain separate from the app's code and dictionary licenses.
