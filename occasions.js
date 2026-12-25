// Days worth marking: visibility days, holidays of many peoples, the sky and
// its creatures. Each leans what is dealt a little its own way for some days,
// fades in and out, and mixes with whatever else is on.
//
// when | name | days at full height, days to gather, days to go, strength, mood
// | flags | hues | emblems | patterns | kinds with their share | hats | palette
// | greeting
//
// when: month/day; month/weekday#which one, -1 the last; e or o and days from
// western or orthodox Easter; or a list of dates, yymmdd.
// mood: bright, calm or quiet. A quiet day holds the bright ones back.
const occasions=`1/7|International Day to End Conversion Therapy|1 2 2 .3 q|Rainbow flag,Transgender flag|lilac,pink|Heart,Butterfly,Candle|Fade|Nightlight .05||#c9b6ff #ffc9de #fff4e0|You are loved just as you are
1/29|National Trans Visibility Day (Brazil)|1 3 2 .4 b|Transgender flag|pink,turquoise|Butterfly,Heart,Transgender symbol|Stripes,Bands|Fluff .05||#5bcefa #f5a9b8 #ffffff|Trans joy, seen and held
2/1|LGBT+ History Month (UK)|28 5 5 .35 c|Rainbow flag,Progress flag,Transgender flag,Lesbian flag,Gay men’s flag,Bisexual flag|violet,pink|Rainbow,Star,Open book|Stripes,Swirl|Slime .05||#e40303 #ffed00 #750787|Every colour has a history
260215 270221 280220 290218 300217 310216 320215|Aromantic Spectrum Awareness Week|7 3 3 .55 b|Aromantic flag,Aroace flag|green,lime|Leaf,Smiling daisy,Linked rings|Stripes,Swirl|Specimen .04||#3da542 #a7d379 #ffffff|Happy Aromantic Spectrum Awareness Week
3/1|Zero Discrimination Day|1 2 2 .35 b|Rainbow flag,Progress flag|pink,turquoise|Butterfly,Heart,Open hand|Swirl|||#ff8fc6 #7de8d8 #fff4e0|Everyone is welcome in the water
3/6#1|Sydney Gay and Lesbian Mardi Gras Parade|1 6 2 .5 b|Rainbow flag,Progress flag,Gay men’s flag,Lesbian flag|pink,orange,violet|Rainbow,Star,Crown,Feather|Confetti,Stripes|Drink .05|top|#ff218c #ffd800 #750787|Happy Mardi Gras
3/1|Bisexual Health Awareness Month|31 4 4 .22 c|Bisexual flag|pink,violet,blue|Heart|Fade|||#d60270 #9b4f96 #0038a8|Take good care, bi friends
3/31|International Transgender Day of Visibility|1 6 4 .75 b|Transgender flag,Progress flag,Bigender flag|turquoise,pink|Butterfly,Heart,Star,Transgender symbol|Stripes,Bands,Swirl|Gift .03,Fluff .05||#5bcefa #f5a9b8 #ffffff|We see you. Happy trans visibility
4/6|International Asexuality Day|1 4 3 .55 b|Asexual flag,Demisexual flag,Aroace flag|violet,lilac|Heart,Cupcake|Stripes,Dots|Fluff .04||#800080 #a3a3a3 #ffffff|Happy International Asexuality Day
4/5#2|Day of Silence|1 2 2 .3 q|Rainbow flag,Transgender flag|lilac,blue|Heart,Candle|Fade|Nightlight .05||#8ea6ff #d3b5ff #fff4e0|Quiet water, open hearts
4/3#2|International Day of Pink|1 3 2 .45 b|Rainbow flag,Progress flag|pink,peach|Heart,Bow|Dipped,Dots|Bath bomb .05||#ff86b4 #ffc9de #ffffff|Pink for kindness
4/20|Lesbian Visibility Week|7 4 3 .6 b|Lesbian flag,Sapphic flag|orange,pink|Flower,Heart,Linked rings|Stripes,Bands|Gift .03||#d52d00 #ff9a56 #d362a4|Happy Lesbian Visibility Week
4/26|Lesbian Visibility Day|1 2 3 .7 b|Lesbian flag|orange,pink|Flower,Heart,Cat|Stripes,Swirl|Fluff .05||#d52d00 #ff9a56 #d362a4|Happy Lesbian Visibility Day
260504 270503 280501 290430 300506 310505 320503|Trans+ History Week|7 3 2 .4 c|Transgender flag,Nonbinary flag,Genderqueer flag|pink,turquoise|Butterfly,Star,Open book|Stripes|||#5bcefa #f5a9b8 #fff4e0|Trans people have always been here
5/17|International Day Against Homophobia, Biphobia and Transphobia|1 5 3 .6 c|Rainbow flag,Progress flag,Transgender flag,Bisexual flag,Lesbian flag,Gay men’s flag|pink,violet,turquoise|Rainbow,Heart,Open hand|Stripes,Swirl|||#ff5fa8 #ffd84a #4ad8ff|Love is welcome here
5/19|Agender Pride Day|1 3 3 .5 b|Agender flag,Nonbinary flag|green,lime|Star,Cloud|Stripes,Rings|Glow .05||#b8f483 #ffffff #b9b9b9|Happy Agender Pride Day
5/22|Harvey Milk Day|1 2 2 .4 b|Rainbow flag,Gay men’s flag|pink,green|Rainbow,Sun,Candle|Stripes|||#26ceaa #ff69b4 #ffed00|Hope will never be silent
5/24|Pansexual and Panromantic Awareness and Visibility Day|1 4 3 .6 b|Pansexual flag|pink,yellow,blue|Heart,Star|Stripes,Swirl|Fluff .04||#ff218c #ffd800 #21b1ff|Happy pan visibility day
6/1|LGBTQ+ Pride Month|30 10 8 .75 b|*|red,orange,yellow,green,blue,violet|Rainbow,Heart,Star,Feather,Transgender symbol|Stripes,Swirl,Confetti,Bands|Gift .04,Drink .04|top,straw|#e40303 #ffed00 #004dff|Happy Pride
6/5|Aromantic Visibility Day|1 2 2 .45 b|Aromantic flag,Aroace flag|green,lime|Leaf,Star|Stripes|||#3da542 #a7d379 #ffffff|Happy Aromantic Visibility Day
6/12|Pulse Night of Remembrance|1 2 2 .35 q|Rainbow flag|lilac,pink|Heart,Candle|Fade|Nightlight .06||#ffd6a8 #c9b6ff #fff4e0|Remembered with love
6/28|Stonewall Anniversary and International LGBTQ+ Pride Day|1 4 4 .9 b|1978 Pride flag,Rainbow flag,Intersex Progress flag,Transgender flag,Lesbian flag,Gay men’s flag,Bisexual flag|red,yellow,blue,violet|Rainbow,Heart,Star,Feather|Stripes,Confetti,Swirl|Gift .05,Drink .05|top,straw|#e40303 #ffed00 #750787|Pride began with courage
7/2|Indian Coming Out Day|1 2 2 .3 b|Rainbow flag,Progress flag|orange,green|Rainbow,Flower,Marigold|Stripes|||#ff9933 #ffffff #138808|Come as you are
7/6|Omnisexual Visibility Day|1 3 2 .45 b|Omnisexual flag|pink,violet|Heart,Star|Stripes,Swirl|||#fe9ace #ff53bf #6760fe|Happy Omnisexual Visibility Day
260713 270712 280710 290709 300708 310714 320712|Non-Binary Awareness Week|7 3 3 .5 b|Nonbinary flag,Genderqueer flag,Genderfluid flag,Agender flag,Bigender flag|yellow,violet|Star,Butterfly|Stripes,Rings|||#fcf434 #ffffff #9c59d1|Happy Non-Binary Awareness Week
7/14|International Non-Binary People’s Day|1 2 3 .7 b|Nonbinary flag,Genderqueer flag,Agender flag,Genderfluid flag|yellow,violet|Star,Butterfly,Planet|Stripes,Swirl|Fluff .05||#fcf434 #ffffff #9c59d1|Happy Non-Binary People’s Day
7/16|International Drag Day|1 3 3 .6 b|Rainbow flag,Progress flag,Gay men’s flag|pink,violet,red|Crown,Star,Bow,Feather|Leopard,Confetti,Swirl|Drink .05|top|#ff218c #ffd84a #8f6bff|Happy International Drag Day
7/26|Polysexual and Polyromantic Visibility Day|1 2 2 .4 b|Polysexual flag|pink,green,blue|Heart,Butterfly|Stripes|||#f61cb9 #07d569 #1c92f6|Happy polysexual visibility day
8/1|Transgender History Month|31 5 5 .25 c|Transgender flag,Bigender flag|turquoise,pink|Butterfly,Open book|Stripes|||#5bcefa #f5a9b8 #ffffff|Long history, bright future
8/0#2|Gay Uncles Day|1 2 1 .3 b|Gay men’s flag,Rainbow flag|mint,blue|Bear,Bow|Stripes|Drink .03|top|#26ceaa #ffffff #5049cc|To every kind gay uncle
8/19|Trans Flag Day|1 3 2 .5 b|Transgender flag|turquoise,pink|Butterfly,Heart,Transgender symbol|Stripes,Bands|||#5bcefa #f5a9b8 #ffffff|Pink, white and blue all day
8/5#-1|Wear It Purple Day|1 3 2 .5 b|Rainbow flag,Progress flag|violet,lilac|Heart,Star,Bow|Dipped,Fade|Bath bomb .05||#8f6bff #c3a2ff #fff4e0|Purple for rainbow young people
9/16|Bisexual Awareness Week|8 3 2 .55 b|Bisexual flag|pink,violet,blue|Heart,Butterfly,Sun and moon|Stripes,Fade|Fluff .04||#d60270 #9b4f96 #0038a8|Happy Bi Week
9/23|Celebrate Bisexuality Day (Bi Visibility Day)|1 2 3 .75 b|Bisexual flag|pink,violet,blue|Heart,Butterfly,Crescent,Sun and moon|Stripes,Fade,Swirl|Gift .03||#d60270 #9b4f96 #0038a8|Happy Bi Visibility Day
10/1|LGBTQ History Month|31 4 4 .3 c|Rainbow flag,Progress flag,Lesbian flag,Gay men’s flag,Bisexual flag,Transgender flag|violet,orange|Rainbow,Open book|Stripes|||#e40303 #ffed00 #750787|Told with pride
10/8|International Lesbian Day|1 3 2 .6 b|Lesbian flag|orange,pink|Flower,Cat|Stripes,Swirl|||#d52d00 #ff9a56 #d362a4|Happy International Lesbian Day
10/11|National Coming Out Day|1 4 3 .65 b|Rainbow flag,Progress flag,Transgender flag,Bisexual flag,Pansexual flag,Asexual flag|pink,yellow,turquoise|Butterfly,Rainbow,Heart,House|Swirl,Confetti|Gift .03||#ff5fa8 #ffd84a #4ad8ff|Come out, or in, at your own pace
10/4#3|Spirit Day|1 2 2 .5 b|Rainbow flag,Progress flag|violet,lilac|Heart,Star,Bow|Dipped|Bath bomb .05||#8f6bff #c3a2ff #fff4e0|Purple for LGBTQ+ youth
10/3#3|International Pronouns Day|1 2 1 .45 b|Transgender flag,Nonbinary flag,Genderqueer flag,Genderfluid flag,Agender flag|lilac,mint|Smiling daisy,Star,Speech bubble|Bands|||#b57edc #ffffff #7de8d8|Your words fit you well
10/17|Genderfluid Visibility Week|8 3 2 .5 b|Genderfluid flag,Bigender flag|pink,violet,blue|Drop,Butterfly|Swirl,Fade,Dripping|Slime .05||#ff76a4 #c011d7 #2f3cbe|Happy Genderfluid Visibility Week
261025 271024 281022 291021 301020 311019 321024|Ace Week|7 3 3 .6 b|Asexual flag,Demisexual flag,Aroace flag|violet,lilac|Heart,Cupcake,Star|Stripes,Dots|Fluff .04||#800080 #a3a3a3 #ffffff|Happy Ace Week
10/26|Intersex Awareness Day|1 4 3 .65 b|Intersex flag,Intersex Progress flag|yellow,violet|Sun,Heart,Linked rings|Rings|||#ffd800 #7902aa #fff4e0|Happy Intersex Awareness Day
11/1|Transgender Awareness Month|30 4 4 .3 c|Transgender flag,Progress flag,Bigender flag|turquoise,pink|Butterfly,Transgender symbol|Stripes|||#5bcefa #f5a9b8 #ffffff|Trans lives are precious
11/0#1|Trans Parent Day|1 2 2 .4 b|Transgender flag|turquoise,pink|Bear,Heart,Open hand|Dots|Fluff .05||#5bcefa #f5a9b8 #ffffff|Happy Trans Parent Day
11/8|Intersex Day of Remembrance|1 2 2 .35 q|Intersex flag,Intersex Progress flag|yellow,lilac|Flower,Candle|Rings,Fade|Nightlight .06||#ffe27a #c3a2ff #fff4e0|Held gently in memory
11/13|Transgender Awareness Week|7 3 1 .55 c|Transgender flag,Progress flag|turquoise,pink|Butterfly,Heart,Transgender symbol|Stripes,Bands|||#5bcefa #f5a9b8 #ffffff|Trans people belong
11/20|Transgender Day of Remembrance|1 1 3 .5 q|Transgender flag|turquoise,pink|Heart,Candle|Fade|Nightlight .08,Leaf lantern .03||#a9dcef #f7cbd4 #fffaf0|Remembered by name, with love
11/23|Polyamory Day|1 2 2 .35 b|Polyamory flag|blue,pink,violet|Heart,Linked rings,Infinity|Stripes|||#009fe3 #e50051 #340c46|Happy Polyamory Day
12/1|World AIDS Day|1 2 3 .45 q|Rainbow flag|red,peach|Heart,Candle,Bow|Fade|Nightlight .07||#d8323c #ffd6c0 #fff4e0|Remembering, and caring still
12/5#2|Purple Friday (Netherlands)|1 2 1 .35 b|Rainbow flag,Progress flag|violet,lilac|Heart,Star,Bow|Dipped|||#8f6bff #c3a2ff #fff4e0|Be who you are
4/9|Sapphic Visibility Day|1 2 2 .4 b|Sapphic flag,Lesbian flag|pink,violet|Flower,Heart|Stripes,Bands|||#fe8ca9 #ffffff #a561ff|Violets for every sapphic
12/31|Malanka and Shchedryi Vechir|1 2 2 .35 b|Embers,Ukrainian flag|blue,yellow,red|Star,Wheat|Zigzag,Bands|Ornament .05|top|#0057b7 #ffd700 #d8323c|Shchedryi vechir, dobryi vechir
260119 270119 280120 290119 300119 310119 320120|Timkat, Ethiopian Epiphany|1 2 2 .35 b||green,yellow,red|Drop,Sun|Bands|Gift .02||#1f9f4a #ffd84a #d8323c|Melkam Timkat
260114 270115 280115 290114 300114 310115 320115|Pongal and Makar Sankranti|4 2 2 .45 b|Sunset|orange,yellow,green|Sun,Leaf,Kite|Zigzag,Dots|Drink .03|straw|#ff9a1f #ffd84a #3f9a55|Happy harvest, warm sun
1/25|Burns Night|1 2 1 .3 c||blue,red,green|Tune,Star|Checks|Drink .05|top|#1f3a6b #b3263a #2f6b4a|A cup of kindness yet
260202 270123 280212 290131 300119 310208 320128|Tu BiShvat|1 2 2 .35 c|Forest|green,pink|Leaf,Flower,Cherries,Tree,Apple|Dots|||#8ccf5a #ffb3d1 #5a3d2b|Happy new year of the trees
260217 270206 280126 290213 300203 310123 320211|Lunar New Year, Spring Festival, Seollal and Tet|15 7 3 .85 b|Embers|red,yellow,pink|Flower,Fish,Star,Paper lantern,Crown,Lotus|Swirl,Dots,Bands|Leaf lantern .06,Gift .06,Fluff .03||#d8202a #ffc83d #ff9ec0|Happy Lunar New Year
260303 270220 280209 290227 300217 310206 320225|Lantern Festival|1 3 2 .6 c|Embers|red,orange,yellow|Fish,Star,Paper lantern|Swirl|Leaf lantern .1,Nightlight .06||#e23a2e #ffb84d #fff0c8|May your lantern shine softly
260218 270207 280226 290214 300305 310222 320212|Losar|3 3 3 .5 b|Aurora|blue,red,yellow,green|Flower,Sun,Kite,Candle|Bands,Stripes|Nightlight .04||#2f6fd0 #e23a2e #ffd84a|Losar Tashi Delek
2/3|Setsubun|1 1 1 .3 b||pink,yellow|Flower,Lotus|Dots|||#ffb3c7 #ffd84a #8ccf5a|Good luck in, kindly
2/6|Sámi National Day|1 2 2 .45 b|Aurora|blue,red,green,yellow|Sun,Star|Zigzag,Bands|||#0035ad #dc241f #ffce00|Lihkku beivviin
2/6|Waitangi Day|1 1 1 .25 c|Lagoon,Forest|green,turquoise|Leaf,Sprout|Swirl|||#2f8f5a #7de8d8 #fff4e0|Ngā mihi o Waitangi
e-51|Carnival|5 5 1 .65 b|Sunset,Sherbet|orange,yellow,green,violet|Star,Tune,Crown,Feather,Drum|Confetti,Zigzag,Leopard|Drink .06|top,straw|#ff8a1f #ffd84a #1fa39a|Happy Carnival
e-52|Fat Thursday|1 2 1 .35 b|Sherbet|pink,peach|Cupcake,Doughnut|Dripping,Confetti|Bath bomb .03||#ff9ec0 #d98a4a #fff4e0|One more doughnut, gently
e-47|Shrove Tuesday (Pancake Day)|1 1 1 .35 b||yellow,peach|Strawberry,Sun|Dripping|||#ffd36e #d98a4a #fff4e0|Happy Pancake Day
260218 270208 280128 290116 300105 301226 311215 321204|Ramadan|29 3 1 .45 c|Aurora,Lagoon|blue,violet,turquoise|Crescent,Star,Paper lantern,Tree|Fade|Leaf lantern .06,Nightlight .06||#13304a #ffd36e #7de8d8|Ramadan kareem
260320 270309 280226 290214 300204 310124 320114|Eid al-Fitr|3 2 3 .75 b|Lagoon|turquoise,green,yellow|Crescent,Star,Flower,Paper lantern,Cupcake|Dots,Rings|Gift .06,Leaf lantern .06||#12b8a0 #ffd36e #fff4e0|Eid Mubarak
260527 270516 280505 290424 300413 310402 320322|Eid al-Adha|4 2 2 .65 c|Lagoon|turquoise,green|Crescent,Star,Flower,Paper lantern,Cupcake|Rings|Gift .04,Leaf lantern .05||#1f9a7a #ffe3a0 #fff4e0|Eid Mubarak
3/1|Mărțișor and Baba Marta|3 3 4 .45 b||red,pink|Flower,Heart,Butterfly|Stripes,Swirl|||#d8202a #ffffff #ffb3c7|A red and white thread for spring
3/3|Hinamatsuri|1 4 1 .45 c|Sherbet|pink,peach,mint|Flower,Bow,Lotus|Dots,Bands|Fluff .04||#ff9ec0 #ffffff #a7dca0|Happy Hinamatsuri
260303 270323 280312 290301 300319 310309 320226|Purim|1 3 1 .5 b|Sherbet|violet,pink,yellow|Star,Crown|Confetti,Checks|Gift .05|top|#8f6bff #ffd84a #ff8fc6|Chag Purim sameach
260304 270322 280311 290301 300320 310309 320327|Holi|2 4 3 .8 b|Sherbet,Rainbow flag|pink,yellow,green,violet|Flower,Rainbow,Sun,Marigold|Confetti,Patches,Swirl|Slime .05,Bath bomb .04||#ff2f8f #ffd000 #21c36a|Happy Holi
3/21|Nowruz|3 6 10 .7 b|Forest,Sherbet|green,yellow,pink|Flower,Fish,Sun,Wheat,Lotus|Dots,Swirl|Egg .04,Specimen .04||#6cc65a #ffd84a #ff9ec0|Nowruz mobarak
260401 270421 280410 290330 300417 310407 320326|Passover|8 3 1 .4 c||green,blue|Flower,Leaf,Cup|Bands|||#8fc7a0 #5a86c8 #fff4e0|Chag Pesach sameach
260405 270405 280404 290404 300405 310405 320404|Qingming Festival|1 2 2 .4 q|Forest|green,mint|Flower,Leaf,Sprout,Candle|Fade|Leaf lantern .04||#a7d3a0 #dfeedd #6f9a86|Remembering, in fresh green
4/13|Songkran, Thai New Year|3 3 3 .65 b|Lagoon|turquoise,blue,yellow|Drop,Flower,Fish,Marigold,Wave|Dripping,Confetti|Bath bomb .05,Drink .04|straw|#22b2c8 #ffd84a #fff4e0|Sawasdee pi mai
4/14|Vaisakhi|1 3 2 .5 b|Sunset|orange,yellow|Sun,Flower,Wheat,Drum,Marigold|Bands,Zigzag|||#ff9a1f #ffd84a #3f9a55|Happy Vaisakhi
4/8|International Romani Day|1 3 2 .5 b||blue,green,red|Flower,Tune,Wave|Rings,Bands|||#0080ff #2fa84f #f03030|Opre Roma
o1|Sham el-Nessim|1 1 2 .4 b|Sherbet|green,yellow|Flower,Fish,Sun|Dots,Patches|Egg .05|straw|#8ccf5a #ffe27a #ff9ec0|Smell the breeze
5/1|May Day and Beltane|1 2 3 .45 b|Forest|green,pink|Flower,Leaf,Marigold|Swirl,Bands||straw|#6cc65a #ff9ec0 #fff06b|A garland for the first of May
5/1|Lei Day|1 2 2 .45 b|Lagoon,Sunset|pink,yellow,turquoise|Flower,Sun,Marigold|Rings,Dots|Drink .05,Leaf lantern .03|straw|#ff6fa3 #ffd84a #12c8b0|Happy Lei Day
5/5|Children’s Day, Kodomo no Hi|1 5 2 .5 b|Lagoon|blue,red,mint|Fish,Leaf,Kite,Lotus|Bands,Zigzag|||#3a7fd8 #e8475a #fff4e0|Fly high, little carp
260505 270525 280514 290503 300521 310511 320429|Lag BaOmer|1 1 1 .3 c|Embers|orange,yellow|Star,Campfire|Fade|Nightlight .05||#ffb02e #f4511e #2b2d42|A warm little fire
5/4#3|Vyshyvanka Day|1 5 3 .7 b|Ukrainian flag|red,blue,yellow|Flower,Leaf,Heart,Star,Sprout|Zigzag,Checks,Bands|Egg .03||#d8202a #1f1a1a #fff8ee|Happy Vyshyvanka Day
260531 270520 280508 290527 300517 310507 320525|Vesak|1 3 3 .6 c|Lagoon,Aurora|yellow,orange,blue|Flower,Star,Lotus,Paper lantern|Fade,Rings|Leaf lantern .08,Nightlight .06||#ffd36e #ff9a5a #fff8e6|Peace to all beings
260524 270513 280502 290520 300509 310528 320516|Buddha’s Birthday, East Asian lantern days|1 3 2 .5 c|Sherbet|pink,green,yellow|Flower,Lotus,Paper lantern|Rings|Leaf lantern .08||#ff9ec0 #8fd694 #ffe27a|A lotus lantern for you
260521 270610 280530 290519 300606 310527 320515|Shavuot|3 2 1 .35 c||green,pink|Flower,Leaf,Wheat,Cupcake|Dots|||#6cc65a #ff9ec0 #fffbe0|Chag Shavuot sameach
o42|Green Week and Trinity Day (Zeleni Sviata)|8 2 2 .45 c|Forest|green,lime|Leaf,Flower,Tree,Marigold|Patches|Specimen .04|straw|#5fae4a #c6e08a #fff4e0|Green branches in every house
260619 270609 280528 290616 300605 310624 320612|Dragon Boat Festival|1 3 2 .5 b|Lagoon|green,turquoise,red|Leaf,Drop,Wave|Zigzag|Drink .03||#1f9a7a #e23a2e #ffd84a|Happy Dragon Boat Festival
6/19|Juneteenth|1 3 2 .6 b||red,green,yellow|Star,Sun|Bands,Stripes|Drink .05||#d8202a #2f8f4a #1a1a1a|Happy Juneteenth, freedom day
260619 270625 280623 290622 300621 310620 320625|Midsummer (Nordic)|2 4 3 .65 b|Forest,Sherbet|green,yellow,blue|Flower,Sun,Strawberry,Marigold,Tree|Swirl,Dots|Specimen .05|straw|#6cc65a #ffe27a #6fb7ff|Glad midsommar
6/21|National Indigenous Peoples Day (Canada)|1 2 2 .4 b|Two-Spirit flag|orange,yellow,green|Sun,Leaf,Flower|Bands|||#ff8a1f #ffd84a #2f8f5a|Happy Indigenous Peoples Day
6/23|Ivana Kupala|2 5 3 .7 b|Forest,Embers,Ukrainian flag|green,yellow,blue|Flower,Leaf,Drop,Marigold,Campfire,Sprout|Swirl,Zigzag|Nightlight .06,Specimen .05|straw|#4f9a4a #ffcf4a #22407a|Let your wreath float far
6/24|Inti Raymi|1 3 2 .55 b|Sunset|yellow,orange,red|Sun,Flower,Feather|Zigzag,Bands|||#ffc21f #ff7a1f #d8322a|Warm greetings to the sun
6/1|Festas Juninas|30 3 3 .25 b|Sunset|yellow,red,blue|Star,Tune,Kite,Campfire,Wheat|Checks,Confetti|Drink .02|straw|#ffd84a #e8475a #3a7fd8|Viva São João
260710 270625 280714 290706 300621 310711 320702|Matariki|3 4 4 .6 c|Aurora,Lagoon|blue,turquoise,violet|Star,Leaf,Sprout|Swirl,Fade|Nightlight .05,Glow .04||#1b2a6b #7de8d8 #fff4e0|Mānawatia a Matariki
7/0#1|NAIDOC Week|8 2 2 .45 b|Embers|red,yellow,orange|Sun,Leaf,Sprout|Bands|||#c0392b #ffcf2e #2a1a16|Happy NAIDOC Week
7/7|Tanabata|1 5 2 .6 c|Aurora,Sherbet|blue,pink,violet|Star,Sprout,Dove|Fade,Stripes|Nightlight .05||#22336b #ff9ec0 #ffe27a|Tie a wish to the bamboo
7/11|Naadam|3 2 2 .45 b|Sunset|blue,red,yellow|Sun,Cloud|Swirl|||#2f7fd8 #e23a2e #ffcf4a|Happy Naadam
7/15|Day of Ukrainian Statehood|1 2 1 .35 b|Ukrainian flag|blue,yellow|Sun,Flower,Smiling daisy,Wheat|Bands|||#0057b7 #ffd700 #fff8ee|Vitaiemo z Dnem Derzhavnosti
7/1|Gion Matsuri|31 3 3 .22 c||red,blue|Tune,Star,Paper lantern|Bands,Checks|Leaf lantern .03||#c8323c #22407a #fff4e0|Kon-kon-chiki-chin, softly
7/1#3|Marine Day (Japan)|1 2 2 .4 b|Lagoon|blue,turquoise|Fish,Drop,Wave,Shell|Swirl||straw|#1467a8 #7de8d8 #fff4e0|Thank you, dear sea
8/13|Obon|4 3 2 .5 q|Lagoon|orange,blue|Flower,Paper lantern,Candle|Fade|Leaf lantern .09,Nightlight .06||#ffcf8a #22407a #fff4e0|A small light to guide you home
260819 270808 280826 290816 300805 310824 320812|Qixi Festival|1 3 2 .45 c|Aurora|pink,violet,blue|Star,Heart,Dove|Fade,Dots|||#ff9ec0 #6a5bd0 #ffe3b3|Two stars across the river
260828 270817 280805 290823 300813 310802 320820|Raksha Bandhan|1 3 1 .45 b|Sunset|orange,red,yellow|Flower,Heart,Cupcake,Marigold|Swirl,Rings|Gift .05||#ff8a1f #d8202a #ffd84a|Happy Raksha Bandhan
8/23|Day of the National Flag of Ukraine|1 3 0 .55 b|Ukrainian flag|blue,yellow|Sun,Heart,Smiling daisy,Wheat|Dipped,Bands|||#0057b7 #ffd700 #fff8ee|Blue sky over yellow wheat
8/24|Independence Day of Ukraine|1 2 4 .75 b|Ukrainian flag|blue,yellow|Sun,Heart,Flower,Smiling daisy,Wheat,Star|Dipped,Bands,Stripes|Gift .04||#0057b7 #ffd700 #fff8ee|Z Dnem Nezalezhnosti, Ukraino
260826 270912 280901 290822 300909 310830 320820|Onam|1 9 2 .5 b|Sunset|yellow,orange,pink|Flower,Leaf,Marigold|Rings,Dots|||#ffc21f #ff7a1f #fff8ee|Happy Onam
260914 270904 280823 290911 300901 310920 320908|Ganesh Chaturthi|3 2 3 .45 b|Sunset|red,orange,yellow|Flower,Leaf,Marigold,Cupcake,Shell|Dots,Swirl|||#e8475a #ff9a1f #ffd84a|Happy Ganesh Chaturthi
260911 270912 280911 290911 300911 310912 320911|Enkutatash, Ethiopian New Year|1 3 3 .5 b||yellow,green,red|Flower,Smiling daisy,Sun|Bands,Dots|||#ffd21f #2f9a4a #e23a2e|Melkam Addis Amet
260911 271001 280920 290909 300927 310917 320905|Rosh Hashanah|3 3 2 .5 c||yellow,red|Star,Leaf,Apple|Dripping,Dots|||#ffb84d #d8323c #fff4e0|Shanah tovah, a sweet new year
260925 270915 281003 290922 300912 311001 320919|Mid-Autumn Festival and Chuseok|3 6 2 .8 c|Embers,Aurora|orange,yellow,violet|Flower,Star,Paper lantern|Fade,Rings|Leaf lantern .1,Nightlight .06,Fluff .04||#ffb84d #fff0c8 #3a2a6b|The same round moon for everyone
260925 271015 281004 290923 301011 311001 320919|Sukkot and Simchat Torah|9 2 1 .4 c|Forest|green,yellow|Leaf,Star,Tree,Apple|Patches|Leaf lantern .04|straw|#5fae4a #ffe27a #d98a4a|Chag Sukkot sameach
260927 270928 280927 290927 300927 310928 320927|Meskel|1 1 1 .35 b|Embers|yellow,orange,green|Flower,Smiling daisy,Campfire|Bands|||#ffd21f #ff8a1f #2f9a4a|Melkam Meskel
261011 270930 280919 291008 300928 311017 321005|Navratri and Durga Puja|9 2 1 .5 b|Sherbet,Sunset|red,yellow,green,blue|Flower,Tune,Marigold,Drum|Zigzag,Rings,Confetti|||#e8202a #ffc21f #1f9a7a|Dance softly, nine nights long
10/9|Hangul Day|1 2 1 .3 c||blue,mint|Star,Open book|Bands|||#3a6fd8 #fff4e0 #e8475a|Happy Hangul Day
10/1#2|Indigenous Peoples’ Day|1 2 2 .4 c|Two-Spirit flag|orange,green,turquoise|Sun,Leaf,Wheat|Zigzag,Bands|||#d9662a #2f8f5a #2fb4b8|Honouring first peoples
261018 271008 281026 291016 301005 311024 321012|Double Ninth Festival (Chongyang)|1 2 2 .4 c|Sunset|yellow,violet|Flower,Leaf,Marigold,Kite|Dots|Drink .03||#ffc83d #a274f0 #fff4e0|Chrysanthemums for our elders
261108 271029 281017 291105 301026 311114 321102|Diwali|3 6 3 .85 b|Embers,Sunset|orange,yellow,pink,violet|Star,Flower,Candle,Marigold|Rings,Confetti,Dots|Nightlight .1,Gift .05||#ffb02e #ff5a8a #5b2a86|Happy Diwali
11/1|Día de Muertos|2 5 2 .65 c|Sunset|orange,pink,violet|Flower,Butterfly,Marigold,Kite,Candle|Confetti,Dots|Nightlight .08||#ff9a1f #ff4f9a #6a3bb0|Marigolds to light the way home
261124 271114 281202 291121 301110 311128 321117|Guru Nanak Gurpurab|1 3 2 .5 c|Sunset|orange,blue|Star,Flower,Candle,Marigold|Fade|Nightlight .07||#ff9a1f #22407a #fff0c8|Light for everyone
261124 271113 281101|Loy Krathong and Yi Peng|2 4 2 .65 c|Lagoon,Aurora|yellow,green,violet|Flower,Star,Leaf,Paper lantern,Lotus|Fade|Leaf lantern .12,Nightlight .06||#ffcf6a #3f9a55 #4b3a8f|Let it float away
12/13|Saint Lucy’s Day|1 3 1 .45 c||yellow,peach|Star,Candle,Doughnut|Fade|Nightlight .07||#fff0c8 #ffcf6a #d8323c|A little light in the dark
261204 271224 281212 291201 301220 311209 321127|Hanukkah|9 2 1 .65 c|Lagoon|blue,yellow|Star,Candle,Doughnut|Bands,Dots|Nightlight .08,Gift .03||#2f6fd0 #ffd36e #fff8ee|Chag Hanukkah sameach
12/21|Yalda Night|1 3 1 .5 c|Embers|red,orange|Star,Leaf,Apple,Candle|Fade|Nightlight .06,Drink .03||#c8203a #ff9a5a #3a1a4a|The long night, warmly shared
261222 271222 281221 291221 301222 311222 321221|Dongzhi Festival|1 2 1 .35 c|Sherbet|pink,peach|Flower|Dots|||#ffb3c7 #fff4e0 #d8323c|Warm bowls, longer days
12/26|Kwanzaa|7 1 1 .5 c||red,green|Star,Candle,Wheat|Bands,Zigzag|Nightlight .06,Gift .03||#c8202a #1a1a1a #2f8f4a|Heri za Kwanzaa
5/25|Africa Day|1 2 2 .45 b|Sunset|green,yellow,red|Sun,Star,Drum|Zigzag,Bands|||#2f9a4a #ffcf2e #d8322a|Happy Africa Day
2/27|International Polar Bear Day|1 2 1 .35 c|Aurora|blue,turquoise|Bear,Paw,Snowflake|Dipped|Fluff .05||#e8f6ff #8fc4ff #2f5f9a|Soft paws on the ice
1/20|Penguin Awareness Day|1 2 1 .35 b|Lagoon|blue,orange|Fish,Dove,Snowflake|Dipped||top|#1f2a44 #ffffff #ffb02e|Waddle along, no hurry
2/2|World Wetlands Day|1 1 1 .3 c|Lagoon,Forest|green,turquoise|Leaf,Fish,Drop,Dove,Wheat|Dripping|Specimen .04||#3f9a55 #7de8d8 #c6b07a|Hush, the reeds are resting
2/12|Darwin Day|1 1 1 .25 c|Forest|green,peach|Leaf,Butterfly,Dove,Turtle|Patches|Specimen .05|top|#3f9a55 #d9b27a #fff4e0|Endless forms most beautiful
2/0#3|World Whale Day|1 3 2 .5 c|Lagoon|blue,turquoise|Drop,Fish|Dipped,Fade|||#1467a8 #8fd0f0 #ffffff|Slow songs from the deep
3/3|World Wildlife Day|1 1 1 .3 c|Forest|green,orange|Paw,Leaf,Butterfly,Tree|Leopard,Patches|Specimen .05||#3f9a55 #ffb27d #5a3d2b|Room for every creature
3/1|World Seagrass Day|1 1 1 .25 c|Lagoon|green,turquoise|Fish,Leaf,Shell,Turtle|Veins|Specimen .04||#2f9a6a #7de8d8 #eafff4|Green meadows under the sea
3/14|Pi Day and International Day of Mathematics|1 3 1 .5 b|Sherbet|blue,yellow|Star|Rings,Checks||top|#4a7bff #ffd36e #fff4e0|Round and round we go
260320 270320 280320 290320 300320 310320 320320|March Equinox|1 3 3 .4 c|Sherbet|green,yellow,blue|Sun,Crescent,Flower,Sun and moon|Dipped,Fade|||#8fe0a0 #ffe27a #8fb8ff|Day and night in balance
3/21|International Day of Forests|1 1 1 .3 c|Forest|green,lime|Leaf,Mushroom,Tree|Patches,Veins|Maple .04,Redwood .04||#1f6650 #8ccf5a #5a3d2b|Tall trees, slow time
3/22|World Water Day|1 2 1 .4 c|Lagoon|blue,turquoise|Drop,Cloud,Wave|Dripping|||#22b2c8 #a9e8ff #ffffff|Every drop is precious
4/3|Find a Rainbow Day|1 2 1 .35 b|Rainbow flag,Sherbet|pink,yellow,blue|Rainbow,Cloud,Sun|Stripes,Fade|||#ff9ecb #fff3b8 #a9d8ff|Look up, there may be one
270405 280424|International Dark Sky Week|7 2 1 .4 c|Aurora|blue,violet|Star,Planet,Crescent|Fade,Dots|Glow .04||#0f1a44 #7a6bff #fff4c8|Lights low, stars bright
4/12|International Day of Human Space Flight and Yuri’s Night|1 2 1 .45 b|Aurora|blue,violet|Rocket,Planet,Star|Dots,Swirl|Glow .04||#13204a #ff7a59 #f6fbff|Floating, just like up there
4/22|Lyrid meteor shower|1 3 2 .35 c|Aurora|blue,violet|Star,Shooting star|Fade,Dots|Glow .04||#0f1a44 #8ea6ff #fff4c8|Wish on a Lyrid tonight
4/22|International Mother Earth Day|1 4 3 .65 b|Forest,Lagoon|green,blue|Leaf,Flower,Butterfly,Tree|Patches|Specimen .05||#3f9a55 #2f8fd8 #fff4e0|Happy Earth Day
4/25|World Penguin Day|1 2 1 .45 b|Lagoon|blue,orange|Fish,Heart,Dove|Dipped||top|#1f2a44 #ffffff #ffb02e|Happy World Penguin Day
4/25|DNA Day|1 1 1 .22 c||turquoise,violet|Heart,Infinity|Swirl|Specimen .03||#12c8b0 #8f6bff #fff4e0|All of us, curled up small
4/5#-1|Arbor Day|1 2 1 .35 c|Forest|green,lime|Leaf,Tree,Sprout|Patches|Maple .03||#3f9a55 #c6e08a #5a3d2b|Plant one, nap under it later
4/28|Save The Frogs Day|1 2 1 .4 b|Forest|green,lime|Drop,Leaf,Lotus|Dots,Patches|Slime .05||#5fc94a #dff0a0 #ff9ec0|Ribbit, very quietly
260425 270508 280429 290512 300504 310426|Astronomy Day, spring|1 2 1 .3 c|Aurora|blue,violet|Planet,Star,Crescent|Rings|Glow .03||#0f1a44 #a274f0 #ffe27a|Clear skies tonight
5/6|Eta Aquariid meteor shower|1 3 2 .35 c|Aurora|blue,turquoise|Star,Shooting star|Fade|Glow .04||#0f1a44 #7de8d8 #fff4c8|Dust of Halley’s comet, softly
5/12|International Day of Plant Health|1 1 1 .22 c|Forest|green,mint|Leaf,Flower,Sprout|Veins|Specimen .03||#5fae4a #b8f0d0 #fff4e0|Leaves up, roots down
5/6#2|World Migratory Bird Day|1 2 1 .35 c|Lagoon|blue,peach|Cloud,Dove|Fade|||#8fc4ff #ffd1a6 #ffffff|Safe travels, small wings
5/16|International Day of Light|1 1 1 .3 c|Aurora,Sherbet|yellow,violet|Rainbow,Sun|Fade,Bands|Diamond .05,Glow .04||#fff3b8 #ff9ecb #8ea6ff|Light, bent into colours
5/20|World Bee Day|1 3 2 .6 b||yellow,orange|Flower,Smiling daisy|Stripes,Dripping|Fluff .05||#ffc21f #3a2a1a #fff4e0|Thank you, little bees
5/22|International Day for Biological Diversity|1 1 1 .35 c|Forest,Lagoon|green,turquoise|Butterfly,Leaf,Fish,Mushroom|Patches,Leopard|Specimen .07||#3f9a55 #22b2c8 #ff9ec0|So many kinds of small
5/23|World Turtle Day|1 3 2 .5 c|Lagoon,Forest|green,turquoise|Leaf,Drop,Turtle|Patches,Checks||straw|#3f9a6a #c6e08a #22b2c8|No rush at all
5/3#-1|World Otter Day|1 2 2 .45 b|Lagoon|turquoise,peach|Fish,Paw,Shell|Dipped|Fluff .05||#8a6244 #ffe3b3 #22b2c8|Hold paws while you float
6/5|World Environment Day|1 1 1 .35 c|Forest,Lagoon|green,blue|Leaf,Cloud,Sprout|Patches|Specimen .04||#3f9a55 #22b2c8 #fff4e0|Look after our one lagoon
6/8|World Oceans Day|1 4 4 .7 b|Lagoon|blue,turquoise|Fish,Drop,Wave,Turtle,Shell|Swirl,Dripping,Fade|Specimen .06|straw|#1467a8 #22b2c8 #eafff4|Happy World Oceans Day
6/16|World Sea Turtle Day|1 2 1 .45 c|Lagoon|green,turquoise|Drop,Fish,Turtle,Shell|Patches|||#2f9a7a #7de8d8 #ffe3b3|Paddle gently home
260621 270621 280620 290621 300621 310621 320620|June Solstice|1 4 3 .45 c|Sunset,Aurora|yellow,orange,blue|Sun,Crescent,Sun and moon|Fade,Rings|Nightlight .04||#ffd36e #ff9a5a #4b3a8f|The sun stands still a while
6/21|World Giraffe Day|1 1 1 .3 b||yellow,orange|Leaf,Paw|Leopard,Patches|||#ffcf6a #a8642a #fff4e0|Long day, longer neck
6/30|International Asteroid Day|1 1 1 .22 c|Aurora|violet,blue|Planet,Star,Shooting star|Dots|Obsidian .04||#4a3a6b #b9b9b9 #ffd36e|Little rocks, long journeys
7/6#3|National Moth Week|9 2 1 .25 c||peach,lilac|Butterfly,Crescent|Veins,Dots|Nightlight .05||#c9a27a #e8d8c0 #7a6bb0|Leave a little lamp on
7/20|International Moon Day (Moon landing anniversary)|1 4 3 .6 c|Aurora|blue,violet,yellow|Crescent,Rocket,Star,Paper lantern|Dots,Fade|Glow .04,Nightlight .04||#1b2040 #fff4e0 #b9b9c9|One small, slow step
7/26|International Day for the Conservation of the Mangrove Ecosystem|1 1 1 .25 c|Forest,Lagoon|green,turquoise|Leaf,Fish,Tree,Shell|Veins|Specimen .04||#2f7a4a #22b2c8 #c69a6a|Roots in the warm shallows
8/8|International Cat Day|1 3 2 .6 b|Sunset|orange,pink|Cat,Paw,Fish|Patches,Leopard,Stripes|Fluff .1||#ffb27d #3a3040 #ffc9de|Purr. Happy Cat Day
8/10|World Lion Day|1 1 1 .25 b|Embers|yellow,orange|Sun,Paw,Crown|Leopard|Fluff .03||#ffc25a #a8642a #fff4e0|A very sleepy lion
8/12|World Elephant Day|1 2 1 .4 c||blue,pink|Leaf,Heart|Veins|||#9aa6b8 #ffc9de #fff4e0|Big ears, soft steps
8/13|Perseid meteor shower|1 5 3 .5 c|Aurora|blue,violet|Star,Planet,Shooting star|Fade,Dots|Glow .06||#0f1a44 #b04ae0 #fff4c8|Lie back, count falling stars
8/26|International Dog Day|1 3 2 .6 b||orange,blue|Paw,Heart|Patches,Dots|Fluff .08||#c98a4a #fff4e0 #4a90d8|Good dog. Happy Dog Day
260829 270828 280826 290825 300824 310830 320828|International Bat Night|2 2 1 .35 c|Aurora|violet,blue|Crescent,Star,Butterfly|Fade|Nightlight .05||#2a2448 #a274f0 #ffd36e|Hang about until dusk
9/2|World Coconut Day|1 1 1 .35 b|Lagoon,Sunset|mint,peach|Leaf,Sun,Shell,Tree|Dipped|Drink .08|straw|#7a5236 #ffffff #6cc65a|Sip slowly
9/7|International Day of Clean Air for blue skies|1 1 1 .25 c|Lagoon|blue|Cloud,Leaf,Kite|Fade|||#8fc4ff #ffffff #dff0ff|Breathe in, breathe out
9/12|World Dolphin Day|1 2 1 .35 b|Lagoon|blue,turquoise|Fish,Drop,Wave|Dipped|||#5a9ad0 #dff0ff #22b2c8|Leap softly
9/16|International Day for the Preservation of the Ozone Layer|1 1 1 .22 c|Lagoon,Aurora|blue,violet|Cloud,Planet|Fade,Rings|||#6fb7ff #c3a2ff #ffffff|A thin blue blanket, mending
9/18|World Bamboo Day|1 1 1 .25 c|Forest|green,lime|Leaf,Sprout|Bands|||#6fb04a #dff0a0 #3a6b3a|Bend a little, sway a little
9/6#3|International Red Panda Day|1 2 1 .45 b|Embers|orange,red|Paw,Leaf,Bear,Sprout|Bands,Dipped|Fluff .07||#c85a2a #fff4e0 #3a2420|Curl up in your own tail
260919 271009 280923 290915 300928 310920|Astronomy Day, autumn|1 1 1 .28 c|Aurora|blue,violet|Planet,Star,Crescent|Rings|Glow .03||#0f1a44 #a274f0 #ffe27a|Clear skies tonight
260923 270923 280922 290922 300922 310923 320922|September Equinox|1 3 3 .4 c|Sunset|orange,yellow,violet|Sun,Crescent,Leaf,Sun and moon|Dipped,Fade|||#e8a060 #ffd36e #6a5bd0|Night and day, side by side
9/6#4|International Rabbit Day|1 2 1 .45 b|Sherbet|pink,peach|Paw,Flower,Heart|Dots|Fluff .1||#ffc9de #fff4e0 #c9a27a|Soft ears, warm paws
10/4|World Space Week|7 2 2 .45 b|Aurora|blue,violet|Rocket,Planet,Star|Dots,Swirl,Rings|Glow .05||#13204a #ff7a59 #8ea6ff|Drift along with us
10/4|World Animal Day|1 2 1 .4 b|Forest|green,orange|Paw,Cat,Bear,Fish|Patches,Leopard|Fluff .07,Specimen .04||#8ccf5a #ffb27d #fff4e0|Kind hands for every paw
10/8|World Octopus Day|1 2 2 .5 b|Lagoon|pink,violet|Heart,Drop,Fish,Shell|Dots,Leopard|Slime .06||#ff7a8a #7a4bc8 #22b2c8|Eight arms, eight small hugs
10/2#2|Ada Lovelace Day|1 1 1 .3 c||violet,mint|Star,Planet|Checks||top|#7a4bc8 #7de8d8 #fff4e0|To every quiet inventor
10/20|International Sloth Day|1 2 2 .5 c|Forest|green,peach|Leaf|Patches|Fluff .07||#a08a68 #8ccf5a #fff4e0|Take all day about it
10/21|Orionid meteor shower|1 3 2 .35 c|Aurora|blue,turquoise|Star,Shooting star|Fade|Glow .04||#0f1a44 #4ad8ff #fff4c8|Orion lets a few fall
10/21|Apple Day|1 2 1 .25 c|Forest|red,green|Leaf,Apple|Dots|Drink .03|straw|#d8323c #8ccf5a #fff4e0|One for you, one for the worm
10/23|International Day of the Snow Leopard|1 1 1 .25 c||blue,lilac|Paw,Cat,Snowflake|Leopard|Fluff .04||#d8dce8 #5a6070 #8fc4ff|Soft as falling snow
11/3|World Jellyfish Day|1 2 2 .45 c|Lagoon,Aurora|pink,violet,turquoise|Drop,Fish|Fade,Dripping|Slime .06,Glow .04||#ff9ecb #a274f0 #4ad8ff|Drift, pulse, drift
11/17|Leonid meteor shower|1 2 2 .3 c|Aurora|blue,orange|Star,Shooting star|Fade|Glow .04||#0f1a44 #ffb84d #fff4c8|A few swift stars
12/5|World Soil Day|1 1 1 .22 c|Forest|green,peach|Leaf,Mushroom,Sprout|Patches|Cocobolo .03||#6b4a32 #8ccf5a #e8c89a|Everything grows from here
12/11|International Mountain Day|1 1 1 .28 c|Aurora|blue,lilac|Cloud,Snowflake|Dipped|Marble .04||#5a6fa8 #ffffff #c3a2ff|High and still
12/14|Geminid meteor shower|1 4 2 .5 c|Aurora|blue,green|Star,Planet,Shooting star|Fade,Dots|Glow .06||#0f1a44 #7df0a8 #fff4c8|Wrap up warm, look up
261221 271222 281221 291221 301221 311222 321221|December Solstice|1 3 2 .4 c|Aurora,Embers|blue,yellow|Sun,Crescent,Sun and moon,Candle|Fade|Nightlight .05||#1b2a6b #ffd36e #dff0ff|The light turns back to us
1/3|Quadrantid meteor shower|1 2 2 .3 c|Aurora|blue,turquoise|Star,Shooting star|Fade|Glow .04||#0f1a44 #a9e8ff #fff4c8|The year’s first falling stars
1/4|World Braille Day|1 1 1 .35 c||blue,yellow|Star,Drop|Dots|||#2f6fd0 #ffd84a #fff4e0|A world to read by touch
1/8|Bubble Bath Day|1 3 2 .55 b|Sherbet,Lagoon|pink,turquoise|Drop,Cloud,Wave|Dots,Dripping|Bath bomb .05||#ffc9de #a9e8ff #ffffff|Plenty of bubbles, no hurry
1/21|National Hugging Day|1 2 1 .45 b|Sherbet|pink,peach|Bear,Heart,Open hand|Dots|Fluff .08||#ffb3c7 #ffd1a6 #fff4e0|One soft hug for you
2/1|World Interfaith Harmony Week|7 1 1 .25 c|Sherbet|blue,green|Star,Sun,Linked rings,Dove|Bands,Rings|||#8fb8ff #b8f0d0 #fff3b8|Many lamps, one light
2/13|World Radio Day|1 1 1 .22 c||peach,turquoise|Tune|Rings|||#ff9a5a #7de8d8 #3a3040|Turned down low
2/17|Random Acts of Kindness Day|1 2 2 .4 b|Sherbet|pink,yellow|Heart,Smiling daisy,Open hand|Dots|Gift .06||#ff9ecb #ffd84a #fff4e0|Leave something nice behind
2/21|International Mother Language Day|1 1 1 .3 c|Sherbet|green,yellow|Tune,Speech bubble|Bands|||#2f8f4a #ffcf2e #fff4e0|Say good night your own way
3/8|International Women’s Day|1 4 3 .65 b|Sunset|violet,yellow,green|Flower,Heart,Marigold|Dots,Swirl|Gift .04||#8f4bd8 #ffd84a #6cc65a|Happy International Women’s Day
260309 270315 280313 290312 300311 310310 320315|Napping Day|1 1 1 .4 c|Sherbet|blue,lilac|Cloud,Crescent,Cat|Fade|Fluff .06,Nightlight .04||#8ea6ff #e8d8ff #fff4e0|Shut your eyes a minute
260313 270319 280317 290316 300315 310314 320319|World Sleep Day|1 7 4 .8 c|Lagoon,Aurora|blue,lilac,violet|Crescent,Cloud,Star,Bear,Cat,Candle|Fade,Dots|Nightlight .1,Fluff .08||#2f3a7a #c3b5ff #fff0c8|Good night. Sleep softly
3/20|World Storytelling Day|1 1 1 .3 c|Sherbet|orange,violet|Star,Crescent,Open book|Swirl|||#ffb84d #6a3bb0 #fff4e0|Once upon a pond
3/20|International Day of Happiness|1 2 2 .5 b|Sherbet|yellow,orange|Smiling daisy,Sun|Dots,Confetti|||#ffd84a #ff9a5a #fff4e0|Happy, in a quiet way
3/21|World Puppetry Day|1 1 1 .25 b||red,blue|Star,Bow|Checks||top|#e8475a #3a7fd8 #ffd84a|Hello from the little stage
3/21|World Poetry Day|1 1 1 .28 c||lilac,blue|Butterfly,Crescent,Open book|Swirl|||#c3a2ff #22407a #fff4e0|A line, a breath, a line
3/27|World Theatre Day|1 1 1 .25 c||red,yellow|Star|Stripes||top|#b3263a #ffcf6a #fff4e0|The curtain falls gently
4/2|International Children’s Book Day|1 1 1 .32 b|Sherbet|yellow,blue|Bear,Star,Open book|Dots|||#ffd84a #5fb0ff #ff8fc6|One more page, then bed
4/15|World Art Day|1 1 1 .32 b|Sherbet|red,yellow,blue|Star,Flower|Patches,Confetti|||#e8475a #ffd84a #3a7fd8|Make a small mess of colour
4/23|World Book and Copyright Day|1 2 1 .35 c||red,peach|Flower,Leaf,Open book|Bands|||#b3263a #ffe3b3 #2f8f83|A rose and a good book
4/29|International Dance Day|1 1 1 .32 b|Sunset|pink,violet|Tune,Star|Swirl|||#ff6fa3 #8f6bff #fff4e0|Sway a little
4/30|International Jazz Day|1 2 1 .4 c|Embers|blue,orange|Tune,Star|Zigzag,Checks|Drink .04|top|#22336b #ffb84d #b04a9d|Soft brushes, slow bass
4/30|Bubble Tea Day|1 1 1 .4 b|Sherbet|peach,lilac|Drop,Cup|Dots|Drink .1||#d9a878 #3a2a24 #d3b5ff|Extra pearls, please
5/15|International Day of Families|1 1 1 .35 c|Rainbow flag,Sherbet|peach,green|Bear,Heart,House,Open hand|Dots|Fluff .05||#ffb27d #8ccf5a #fff4e0|Every kind of family
5/18|International Museum Day|1 1 1 .25 c||turquoise,orange|Star,Butterfly|Checks|Specimen .04,Marble .03||#2f8f83 #ff9a5a #fff4e0|Please do touch
5/19|World Fair Play Day|1 1 1 .22 b||green,blue|Star,Heart|Bands|||#3fbf6a #3a7fd8 #fff4e0|After you
5/21|International Tea Day|1 2 1 .4 c|Forest|green,orange|Leaf,Cup|Swirl|Drink .08||#8a9a4a #d98a4a #fff4e0|The kettle is on
5/25|Towel Day|1 1 1 .3 b|Lagoon|turquoise,lime|Planet,Rocket,Fish|Stripes|Bath bomb .05||#7de8d8 #c6f06a #fff4e0|Don’t panic
6/3|World Bicycle Day|1 1 1 .28 b||mint,red|Sun,Cloud|Rings|||#7de8d8 #e8475a #fff4e0|Roll along slowly
6/5#1|National Doughnut Day|1 2 1 .45 b|Sherbet|pink,peach|Cupcake,Heart,Doughnut|Dripping,Confetti,Rings|Bath bomb .03||#ff8fc6 #d98a4a #fff4e0|Round, soft and sugared
6/11|International Day of Play|1 2 2 .5 b|Sherbet|red,yellow,blue|Star,Bear,Rocket,Kite|Confetti,Checks,Dots|Fluff .05||#ff5a5a #ffd84a #4a9aff|Come and play
6/18|International Picnic Day|1 1 1 .35 b||red,green|Strawberry,Cherries,Sun|Checks|Drink .06|straw|#e8475a #fff4e0 #8ccf5a|Room on the blanket
6/21|International Day of Yoga|1 1 1 .28 c|Sherbet|lilac,mint|Sun,Leaf,Lotus|Fade|||#c3a2ff #b8f0d0 #fff4e0|Breathe in, breathe out
6/21|Make Music Day (Fête de la Musique)|1 3 1 .55 b|Sherbet,Sunset|pink,blue,yellow|Tune,Star,Drum|Swirl,Confetti||top|#ff6fa3 #4a9aff #ffd84a|Hum along
7/7|World Chocolate Day|1 1 1 .35 c||peach,red|Heart,Bow|Dripping,Checks|Gift .04||#6b4028 #d9a878 #fff4e0|Let it melt
7/12|International Day of Hope|1 1 1 .32 c|Aurora,Sherbet|yellow,blue|Sun,Star,Rainbow,Sprout|Fade|Nightlight .04||#ffe27a #8fb8ff #fff4e0|A small light is enough
7/17|World Emoji Day|1 1 1 .3 b||yellow|Heart,Smiling daisy,Speech bubble|Dots|Slime .05||#ffd84a #ff6fa3 #3a3040|A round yellow smile
7/0#3|National Ice Cream Day|1 3 2 .6 b|Sherbet|pink,mint,peach|Ice cream,Cherries,Strawberry|Dripping,Confetti,Dipped|Drink .06|straw|#ffb3d1 #b8f0d0 #fff4e0|Two scoops, slowly
7/20|International Chess Day|1 1 1 .28 c||peach,violet|Crown|Checks|Blackwood .04,Ivory .04|top|#2b2226 #f0e0c0 #8a5a3a|No hurry. Your move
7/30|International Day of Friendship|1 3 2 .5 b|Sherbet,Rainbow flag|yellow,pink|Heart,Smiling daisy,Bear,Open hand|Swirl,Bands|Gift .05||#ffd84a #ff8fc6 #7de8d8|Glad you are here, friend
8/12|International Youth Day|1 1 1 .28 b|Sherbet|orange,turquoise|Star,Rocket,Kite|Confetti|||#ff9a5a #12c8b0 #fff4e0|Still growing, all of us
9/9|National Teddy Bear Day|1 3 2 .6 c|Sherbet|peach,pink|Bear,Bow,Heart|Patches,Checks|Fluff .12||#c98a4a #ffe3b3 #ff94bd|Tuck your bear in too
9/19|International Talk Like a Pirate Day|1 2 1 .4 b|Lagoon|red,yellow|Fish,Star,Wave,Dove|Stripes|Gift .04||#2b2d42 #e8475a #ffcf6a|Yarr, softly now
9/21|International Day of Peace|1 3 2 .5 c|Lagoon,Sherbet|blue,mint|Cloud,Flower,Dove|Fade|Nightlight .05||#a9d8ff #ffffff #b8f0d0|Peace, near and far
10/1|International Coffee Day|1 1 1 .32 c||peach,orange|Heart,Cloud,Cup|Swirl|Drink .06||#6b4028 #d9a878 #fff4e0|Decaf, at this hour
10/1|International Music Day|1 1 1 .3 c|Sherbet|violet,blue|Tune|Swirl|||#8f6bff #4a9aff #fff4e0|One long, low note
10/1|International Day of Older Persons|1 1 1 .28 c||lilac,peach|Flower,Heart,Cup|Checks|||#c3b5e0 #ffe3c8 #fff4e0|Sit with us a while
10/2|International Day of Non-Violence|1 1 1 .25 c||mint,peach|Flower,Dove|Fade|||#b8f0d0 #ffe3b3 #fff4e0|Gently does it
10/5#1|World Smile Day|1 1 1 .4 b|Sherbet|yellow,orange|Smiling daisy,Sun,Speech bubble|Dots|Slime .05||#ffd84a #ff9a5a #fff4e0|A small smile will do
10/4|Cinnamon Bun Day (Kanelbullens dag)|1 1 1 .35 c||peach|Flower,Doughnut,Cup|Swirl|Drink .04||#c98a4a #ffe3b3 #fff4e0|Warm from the oven
10/9|World Post Day|1 1 1 .28 c||red,blue|Heart,Open book|Stripes|Gift .05||#e8475a #4a7bff #fff4e0|A letter, just for you
10/11|International Day of the Girl Child|1 1 1 .32 b|Sherbet|pink,violet|Star,Rocket,Flower,Kite|Dots|||#ff8fc6 #a274f0 #fff4e0|Dream as big as you like
10/24|World Origami Days|19 2 2 .35 c|Sherbet|red,mint|Butterfly,Star,Dove,Wave|Checks,Zigzag|||#e8475a #b8f0d0 #fff4e0|Fold, crease, breathe
11/13|World Kindness Day|1 3 2 .5 b|Sherbet|pink,yellow|Heart,Smiling daisy,Open hand|Dots,Swirl|Gift .05||#ff9ecb #ffe27a #fff4e0|Be soft with everyone
11/20|World Children’s Day|1 2 1 .35 b|Sherbet|blue,yellow|Bear,Star,Rocket,Kite|Confetti,Dots|Fluff .05||#4a9aff #ffd84a #ff8fc6|For every small person
11/21|World Hello Day|1 1 1 .25 b||yellow,turquoise|Smiling daisy,Speech bubble|Dots|||#ffd84a #7de8d8 #fff4e0|Oh, hello
2/11|International Day of Women and Girls in Science|1 1 1 .32 b||violet,turquoise|Rocket,Planet,Leaf|Dots,Rings|Specimen .04||#8f6bff #12c8b0 #fff4e0|Curious girls, bright worlds
260228 270228 280229 290228 300228 310228 320229|Rare Disease Day|1 2 1 .35 c|Sherbet|pink,blue,green|Heart,Star,Open hand|Zigzag,Patches|||#ff5fa8 #4a9aff #6cc65a|Rare, and never alone
3/1#3|Neurodiversity Celebration Week|5 3 2 .55 b|Sherbet,Rainbow flag|violet,turquoise,orange|Butterfly,Star,Planet,Infinity|Swirl,Confetti|Slime .04||#8f6bff #12c8b0 #ffb02e|All kinds of minds
3/21|World Down Syndrome Day|1 3 2 .5 b|Sherbet|yellow,blue|Heart,Sun|Stripes,Dots,Zigzag|||#ffd84a #3a7fd8 #ff8fc6|Odd socks welcome
3/21|International Day for the Elimination of Racial Discrimination|1 1 1 .28 c|Sherbet|orange,turquoise|Heart,Star,Open hand|Bands|||#d98a4a #7a4a2e #fff4e0|Every shade belongs
3/26|Purple Day for Epilepsy Awareness|1 1 1 .35 c||violet,lilac|Flower,Heart,Wheat|Dipped,Fade|||#8f6bff #c3a2ff #fff4e0|Lavender for company
3/30|World Bipolar Day|1 1 1 .32 c|Sherbet|yellow,blue|Sun,Crescent,Sun and moon|Dipped,Fade|||#ffd84a #3a5fc8 #fff4e0|High or low, you are welcome
4/2|World Autism Awareness Day|1 3 3 .55 c|Sherbet,Rainbow flag|yellow,turquoise,violet|Butterfly,Planet,Star,Infinity|Swirl,Rings|||#ffcf4a #7de8d8 #a274f0|Be exactly as you are
4/7|World Health Day|1 1 1 .25 c||green,blue|Heart,Leaf,Apple|Dots|||#6cc65a #8fc4ff #fff4e0|Rest counts too
5/1|Mental Health Awareness Month|31 3 3 .22 c|Sherbet,Lagoon|green,mint|Cloud,Leaf,Bow,House|Fade|Nightlight .03||#8fd6a0 #d8f0e0 #fff4e0|One breath at a time
5/4#3|Global Accessibility Awareness Day|1 1 1 .32 c|Disability Pride flag|blue,yellow|Star,House|Bands|||#2f5fd0 #ffd84a #fff4e0|Room for everyone
5/21|World Day for Cultural Diversity for Dialogue and Development|1 1 1 .3 b|Sherbet,Sunset|orange,turquoise,pink|Flower,Tune,Sun,Speech bubble|Zigzag,Patches|||#ff8a4a #12b8a0 #ff6fa3|Many songs, one shore
6/13|International Albinism Awareness Day|1 1 1 .32 c||peach,yellow|Sun,Heart|Fade||straw|#fff0d8 #ffd84a #e8a04a|Shade, sunlight and care
6/18|Autistic Pride Day|1 3 2 .6 b|Rainbow flag,Sherbet|red,yellow,green,blue|Rainbow,Star,Planet,Infinity|Swirl,Rings,Stripes|Slime .05||#ff5a5a #ffd84a #4a9aff|Happy Autistic Pride Day
6/20|World Refugee Day|1 2 1 .4 c|Lagoon|blue,peach|Heart,Star,House,Open hand|Fade|Nightlight .05||#6fb0e0 #ffe3c8 #fff4e0|There is room by the lamp
7/1|Disability Pride Month|31 4 4 .45 b|Disability Pride flag|red,yellow,blue,green|Star,Heart,Sun,Wheelchair,Infinity|Bands,Zigzag|||#cf7280 #eede77 #7bc2e0|Happy Disability Pride
7/18|Nelson Mandela International Day|1 1 1 .3 c||green,yellow|Heart,Sun,Open hand|Bands|||#2f8f4a #ffcf2e #fff4e0|A little time for others
8/9|International Day of the World’s Indigenous Peoples|1 2 1 .42 c|Two-Spirit flag|green,orange,turquoise|Leaf,Sun,Drop|Zigzag,Bands|||#3f9a55 #d9662a #2fb4b8|Honouring first peoples everywhere
8/19|World Humanitarian Day|1 1 1 .28 q||blue,peach|Heart,Candle,Open hand|Fade|Nightlight .05||#a9c8e8 #ffe3c8 #fff4e0|Thank you to those who help
8/31|International Day for People of African Descent|1 1 1 .35 b|Sunset|green,yellow,red|Sun,Star,Drum|Zigzag,Bands|||#2f9a4a #ffcf2e #c8322a|Roots, rhythm and light
9/10|World Suicide Prevention Day|1 2 2 .4 q|Aurora|yellow,blue|Star,Heart,Candle|Fade|Nightlight .08||#ffe3a0 #6a86c8 #fff4e0|Stay. The light is on for you
260921 270920 280918 290924 300923 310922 320920|International Week of Deaf People|7 2 1 .4 b|Lagoon|turquoise,yellow,blue|Star,Heart,Open hand|Swirl|||#3399ff #ffd84a #0000cc|Hands can sing
9/23|International Day of Sign Languages|1 1 1 .5 b|Lagoon|turquoise,yellow,blue|Star,Heart,Open hand|Swirl,Bands|||#3399ff #ffd84a #0000cc|Hello, in every sign
10/1|ADHD Awareness Month|31 2 2 .25 b|Sherbet|orange,turquoise|Butterfly,Star,Rocket,Infinity|Confetti,Swirl|||#ff9a3a #12c8b0 #fff4e0|Wander wherever you like
10/6|World Cerebral Palsy Day|1 1 1 .35 b|Disability Pride flag|green,mint|Heart,Leaf,Wheelchair|Dipped|||#2fbf6a #b8f0d0 #fff4e0|Green for good company
10/10|World Mental Health Day|1 3 2 .5 c|Lagoon,Sherbet|green,mint,blue|Cloud,Heart,Sun,Bow,House|Fade|Nightlight .05,Fluff .04||#8fd6a0 #a9d8ff #fff4e0|It is all right to rest
10/15|Pregnancy and Infant Loss Remembrance Day|1 1 1 .32 q||pink,blue|Star,Candle|Fade|Nightlight .07||#ffd6e2 #cfe4ff #fffaf0|A small light, always kept
10/15|International Day of Rural Women|1 1 1 .22 c|Forest|green,yellow|Leaf,Sun,Flower,Wheat|Checks||straw|#6cae4a #ffd36e #fff4e0|Thank you for the harvest
10/22|International Stuttering Awareness Day|1 1 1 .32 c|Lagoon|turquoise,mint|Tune,Drop,Speech bubble|Swirl|||#22b2b8 #b8f0e8 #fff4e0|Take all the time you need
10/29|International Day of Care and Support|1 1 1 .22 c|Sherbet|pink,peach|Heart,Open hand|Fade|||#ffb3c7 #ffe3c8 #fff4e0|Thank you for caring
12/3|International Day of Persons with Disabilities|1 2 2 .5 c|Disability Pride flag|violet,yellow|Heart,Star,Wheelchair,House|Bands|||#a274f0 #eede77 #7bc2e0|All of us, all the way in
12/10|Human Rights Day|1 2 1 .42 c|Rainbow flag,Progress flag|blue,yellow|Star,Heart,Dove,Open hand|Bands|Nightlight .04||#3a7fd8 #ffd84a #fff4e0|Free and equal, every one
12/18|International Migrants Day|1 1 1 .28 c|Lagoon|blue,orange|Star,Cloud,Dove,House|Fade|||#6fb0e0 #ffb27d #fff4e0|Welcome in from the sea
8/6|Hiroshima Peace Memorial Day|1 1 3 .35 q|Lagoon|peach,blue|Paper lantern,Dove|Fade|Leaf lantern .07||#ffd8a8 #6a86b8 #fffaf0|A lantern on the river, for peace
11/11|Remembrance Day (Armistice Day)|1 2 1 .35 q||red,peach|Flower,Candle|Fade|Nightlight .06||#c8424a #e8dcc8 #6f8a6a|A quiet moment, together
11/2|All Souls’ Day|1 0 1 .3 q||peach,yellow|Flower,Candle,Marigold|Fade|Nightlight .07||#ffe0b0 #c8b8d8 #fffaf0|A candle for those we miss
11/6#4|Holodomor Memorial Day|1 1 1 .35 q||peach,yellow|Candle,Wheat|Fade|Nightlight .08||#ffe0b0 #b89a6a #fffaf0|A candle in the window`.split('\n').map(row=>{
 const [when,name,course,flags,hues,emblems,patterns,kinds,hats,palette,cheer]=row.split('|'),[days,lead,tail,strength,mood]=course.split(' '),list=s=>s?s.split(','):[];
 return {id:'mod '+name,name,when,days:+days,lead:+lead,tail:+tail,strength:+strength,mood,cheer,palette:palette.split(' '),hats:list(hats),
  kinds:list(kinds).map(k=>{const at=k.lastIndexOf(' ');return [k.slice(0,at),+k.slice(at)]}),
  lean:{flag:list(flags),scheme:list(flags),hue:list(hues),emblem:list(emblems),pattern:list(patterns),hat:list(hats),palette:['mod '+name]}}
});
// Days are numbered as in tides.js. Orthodox Easter is reckoned by the older
// calendar, 13 days behind in this century.
const dayNumber=(y,m,d)=>Date.UTC(y,m-1,d)/864e5,numberOf=at=>dayNumber(at.getFullYear(),at.getMonth()+1,at.getDate());
function orthodoxOf(y){
 const d=(19*(y%19)+15)%30,n=d+(2*(y%4)+4*(y%7)-d+34)%7+114;
 return dayNumber(y,n/31|0,n%31+14)
}
// The day one is on in a year, or NaN in a year it has no date for.
function occasionDay({when},year){
 if(when[0]==='e')return easterOf(year)/864e5+ +when.slice(1);
 if(when[0]==='o')return orthodoxOf(year)+ +when.slice(1);
 const at=/^(\d+)\/(\d+)(?:#(-?\d))?$/.exec(when);
 if(!at){
  const own=when.split(' ').find(d=>+d.slice(0,2)===year%100);
  return own?dayNumber(year,+own.slice(2,4),+own.slice(4)):NaN
 }
 const [,m,d,nth]=at.map(Number);
 if(!nth)return dayNumber(year,m,d);
 const edge=nth>0?dayNumber(year,m,1):dayNumber(year,m+1,1)-7,first=edge+(d-(edge+4)%7+7)%7;
 return nth>0?first+7*(nth-1):first
}
// Nothing dealt before this day changes its looks: days before it have none.
const firstOccasion=20813;
const marked=new Map();
// What is on: [occasion, how strongly from 0 to 1], the strongest first.
function occasionsOn(day){
 if(marked.has(day))return marked.get(day);
 const list=[],year=new Date(day*864e5).getUTCFullYear(),soft=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
 if(day>=firstOccasion)for(const o of occasions){
  let most=0;
  for(const y of [year-1,year,year+1]){
   const at=occasionDay(o,y);
   if(at===at)most=Math.max(most,Math.min(soft((day-at+o.lead+1)/(o.lead+1)),soft((at+o.days+o.tail-day)/(o.tail+1))))
  }
  if(most)list.push([o,most*o.strength])
 }
 const hush=Math.max(0,...list.filter(([o])=>o.mood==='q').map(([,s])=>s));
 for(const one of list)if(one[0].mood==='b')one[1]*=1-Math.min(.85,1.6*hush);
 list.sort((a,b)=>b[1]-a[1]);
 if(marked.size>400)marked.clear();
 marked.set(day,list);
 return list
}
// What they call for out of one list of names, and how strongly.
function callsOf(realm,day){
 const calls=new Map();
 for(const [o,s] of occasionsOn(day)){
  const names=o.lean[realm]??[];
  for(const name of names[0]==='*'?flagNames:names)calls.set(name,(calls.get(name)??0)+s/(names[0]==='*'?flagNames.length:names.length))
 }
 return calls
}
// Colours for the days they are on, and what came into the lists with them.
palettes.push(...occasions.map(o=>o.palette));paletteNames.push(...occasions.map(o=>o.id));
const newcomers=new Set([...emblemNames.slice(emblemNames.indexOf('Candle')),...schemeNames.slice(schemeNames.indexOf('Ukrainian flag'))]);
const unheard=(name,day)=>name.startsWith('mod ')||day<firstOccasion&&newcomers.has(name);
const occasionBy=new Map(occasions.map(o=>[o.id,o]));
// Five lights: its own flag when it has one, else its colours.
const lightsOf=o=>schemes.find(s=>s.name===o.lean.flag[0]&&flagNames.includes(s.name))?.stripes.filter(hex=>hex>'#1')??o.palette;
// The first day from some day on that one is at its height, or null.
function nextDay(o,from){
 const year=new Date(from*864e5).getUTCFullYear(),days=[year-1,year,year+1].map(y=>occasionDay(o,y)).filter(d=>d+o.days>from);
 return days.length?Math.max(from,Math.min(...days)):null
}
// Its colours side by side.
const ribbonOf=o=>'linear-gradient(90deg,'+lightsOf(o).flatMap((c,i,all)=>[c+' '+100*i/all.length+'%',c+' '+100*(i+1)/all.length+'%'])+')';
