// What can be laid over any piece, one layer on another: patterns that run
// through all of it, and emblems. Each takes one, two or three colours.
//
// A layer: {stencil, colours, part, stuck, spread, size, turn, across, up}.
//  part    0 all of it, 1 its body, 2 and 3 its other parts (see partsOf)
//  stuck   0 it colours the material itself, 1 it is a sticker on top
//  spread  emblems only: 0 one of them, 1 all round
//
// Pictures are drawn in a box of 24, one path per colour, each over the last.
// '~w' before a path strokes it that wide instead of filling it.
const patterns=[
 {name:'All of it',art:['M3 3h18v18H3Z']},
 {name:'Dipped',art:['M3 11c3 2 6-2 9 0s6 2 9 0v10H3Z']},
 {name:'Stripes',art:['M3 4h18v3H3ZM3 10.500h18v3H3ZM3 17h18v3H3Z']},
 {name:'Dots',art:['M9 7a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM20 7a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM14.500 13a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM9 19a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM20 19a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z']},
 {name:'Checks',art:['M3 3h6v6H3ZM15 3h6v6h-6ZM9 9h6v6H9ZM3 15h6v6H3ZM15 15h6v6h-6Z']},
 {name:'Patches',art:['M3 3h8c1 4-3 4-3 7s-3 3-5 2ZM14 7c3-3 7-1 7 3s-3 4-5 3-4-4-2-6ZM8 15c4-2 7 1 6 6H6c-1-2 0-5 2-6Z']},
 {name:'Veins',art:['~1.6 M3 7c5 0 5 5 9 4s5-6 9-6M8 9c1 5-2 6-2 12M13 11c4 2 4 6 8 7']},
 {name:'Dripping',art:['M3 3h18v9c-1 3-3 3-3 0-1-3-3-2-3 1v5c-1 3-3 3-3 0v-6c-1-2-3-2-3 0v3c-1 3-3 3-3 0v-3c-1-2-2-1-3 1Z']},
 {name:'Fade',art:['M3 3h18v18H3Z','M3 13c4 3 6-3 10 0s5 1 8 0v8H3Z']},
 {name:'Swirl',art:['M3 3h18v18H3Z','~2.6 M12 12c1-3 5-1 4 2-2 5-10 3-9-3C8 4 18 4 20 11']},
 {name:'Rings',art:['M3 3h18v18H3Z','~2.4 M12 4a8 8 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0']},
 {name:'Leopard',art:['M7 5a2 2 0 1 0 .01 0M16 6a2 2 0 1 0 .01 0M11 14a2 2 0 1 0 .01 0M18 16a2 2 0 1 0 .01 0','~1.7 M4 8c-1-4 4-6 6-3M14 10c5 2 7-4 3-6M8 17c1 4 7 3 6-1M20 14c3 3 0 7-3 6']},
 {name:'Zigzag',art:['M3 3h18v18H3Z','~2.6 M2 9l4-4 4 4 4-4 4 4 4-4M2 18l4-4 4 4 4-4 4 4 4-4']},
 {name:'Bands',art:['M3 3h18v6H3Z','M3 9h18v6H3Z','M3 15h18v6H3Z']},
 {name:'Camouflage',art:['M3 3h18v18H3Z','M3 5c5-2 9 1 7 5s-5 2-7 3ZM21 13c-5-1-8 2-7 8h7Z','M13 3c-1 4 3 6 8 5V3ZM3 16c4-2 7 1 5 5H3Z']},
 {name:'Confetti',art:['M4 5l3-1 1 2-3 1ZM15 11l3 1-1 2-3-1ZM8 18l3-1 1 2-3 1Z','M13 4l2 2-2 2-2-2ZM5 11l2 2-2 2-2-2ZM18 17l2 2-2 2-2-2Z','M19 5l2 1-1 3-2-1ZM10 10l2 1-1 3-2-1ZM4 18l2 1-1 2-2-1Z']}
];
const emblems=[
 {name:'Heart',fond:'hearts',art:['M12 20C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 12 19 15 12 20Z']},
 {name:'Star',fond:'stars',art:['M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8Z']},
 {name:'Crescent',fond:'the moon',art:['M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z']},
 {name:'Cloud',fond:'clouds',art:['M7 19a4 4 0 0 1-.6-8A5.500 5.500 0 0 1 17 9.500 4.800 4.800 0 0 1 17 19Z']},
 {name:'Bolt',fond:'lightning',art:['M14 3 5 13.500h5.500L9 21l10-11.500h-6Z']},
 {name:'Paw',fond:'paws',art:['M12 12c3 0 6 4 5 6.500s-3 1.500-5 1.500-4 1-5-1.500S9 12 12 12ZM7.300 11.500a1.900 2.500 0 1 1-3.800 0 1.900 2.500 0 0 1 3.800 0ZM11.300 7a1.900 2.600 0 1 1-3.800 0 1.900 2.600 0 0 1 3.800 0ZM16.500 7a1.900 2.600 0 1 1-3.800 0 1.900 2.600 0 0 1 3.800 0ZM20.500 11.500a1.900 2.500 0 1 1-3.800 0 1.900 2.500 0 0 1 3.800 0Z']},
 {name:'Tune',fond:'music',art:['M9 5l11-2v13a3 2.500 0 1 1-2-2.400V8l-7 1.300V18a3 2.500 0 1 1-2-2.400Z']},
 {name:'Drop',fond:'raindrops',art:['M12 3c4 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 11 8 8 12 3Z']},
 {name:'Cat',fond:'cats',art:['M5 4l4 3.500h6L19 4c1.500 4 2 6 2 8.500 0 4.500-4 7.500-9 7.500s-9-3-9-7.500C3 10 3.500 8 5 4Z']},
 {name:'Flower',fond:'flowers',art:['M12 12C6 9 7 3 12 3s6 6 0 9c3-6 9-5 9 0s-6 6-9 0c6 3 5 9 0 9s-6-6 0-9c-3 6-9 5-9 0s6-6 9 0Z','M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z']},
 {name:'Cherries',fond:'cherries',art:['M11 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM21 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z','~1.7 M7 13c1-5 4-8 9-9M17 12c0-4-1-6-1-8M16 4c2-1 4 0 5 1.500-2 1-4 .5-5-1.500']},
 {name:'Sun',fond:'sunshine',art:['M12 2l2 4 4-1.500-.5 4.500 4.500 1-3.500 3 2.500 3.500-4.500.5.500 4.500-4-2-3 3.500-1.500-4.300L4 20l1.500-4.300L2 13l4-2-1.500-4.500 4.500.5Z','M17 12.500a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z']},
 {name:'Planet',fond:'planets',art:['M18.500 12a6.500 6.500 0 1 1-13 0 6.500 6.500 0 0 1 13 0Z','~1.700 M6 14c-3 2-4 3.500-3.500 4.300C4 20 21 9.500 21.500 6.500 21.700 5.300 19.500 5.500 17 6.500']},
 {name:'Leaf',fond:'leaves',art:['M4 20C3 9 9 3 21 3c0 12-6 18-17 17Z','~1.400 M4 20 16 8M8.500 15.500V10M8.500 15.500H14M12 12V7.500M12 12h4.500']},
 {name:'Bow',fond:'bows',art:['M12 12C8 6 3 5 3 7v10c0 2 5 1 9-5 4 6 9 7 9 5V7c0-2-5-1-9 5Z','M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z']},
 {name:'Butterfly',fond:'butterflies',art:['M12 12C10 5 3 3 3 7c0 3 2 5 5 5.500C5 13 4 15 5 18c2 3 6 1 7-5 1 6 5 8 7 5 1-3 0-5-3-5.500 3-.5 5-2.500 5-5.500 0-4-7-2-9 5Z','M12 8.500c1.300 0 1.400 9.500 0 10.500-1.400-1-1.300-10.500 0-10.500ZM8 8a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0ZM19 8a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0Z']},
 {name:'Ghost',fond:'ghosts',art:['M4.500 21V11a7.500 7.500 0 0 1 15 0v10l-3-2-2.300 2L12 19l-2.300 2-2.200-2Z','M10.500 11a1.300 1.800 0 1 1-2.600 0 1.300 1.800 0 0 1 2.600 0ZM16.100 11a1.300 1.800 0 1 1-2.600 0 1.300 1.800 0 0 1 2.600 0ZM10.700 14.500h2.600c0 2-2.600 2-2.600 0Z']},
 {name:'Crown',fond:'crowns',art:['M3 7l5 4 4-7 4 7 5-4-2 12H5Z','M12 17a1.700 1.700 0 1 1 .01 0M7.500 17a1.200 1.200 0 1 1 .01 0M16.500 17a1.200 1.200 0 1 1 .01 0']},
 {name:'Fish',fond:'fish',art:['M3 12c3-5 9-6 13-1.500L21 7c-1 3-1 7 0 10l-5-3.500C12 18 6 17 3 12Z','M8 11a1.200 1.200 0 1 1-2.400 0A1.200 1.200 0 0 1 8 11ZM10 8.500c2 2 2 5 0 7h1.500c2-2 2-5 0-7Z']},
 {name:'Strawberry',fond:'strawberries',art:['M12 21C6 18 3.500 13 4.500 9.500 6 6 10 7 12 7s6-1 7.500 2.500C20.500 13 18 18 12 21Z','M12 8C9 10 7 9.500 6 8c2-.5 3-1.500 4-2l1.200-3h1.600L14 6c1 .5 2 1.500 4 2-1 1.500-3 2-6 0Z','M9 12.500a.8 1.100 0 1 1-1.600 0 .8 1.100 0 0 1 1.600 0ZM12.800 13.500a.8 1.100 0 1 1-1.600 0 .8 1.100 0 0 1 1.600 0ZM16.600 12.500a.8 1.100 0 1 1-1.600 0 .8 1.100 0 0 1 1.600 0ZM10.800 16.500a.8 1.100 0 1 1-1.600 0 .8 1.100 0 0 1 1.600 0ZM14.800 16.500a.8 1.100 0 1 1-1.600 0 .8 1.100 0 0 1 1.600 0Z']},
 {name:'Mushroom',fond:'mushrooms',art:['M3 13C3 7 7 3.500 12 3.500S21 7 21 13c0 1.500-18 1.500-18 0Z','M9 13.500h6c0 3 .8 4 .8 5.500 0 2.500-7.600 2.500-7.600 0 0-1.500.8-2.500.8-5.500Z','M10.500 7.500a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0ZM17 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM8 11.300a1.100 1.100 0 1 1-2.200 0 1.100 1.100 0 0 1 2.200 0Z']},
 {name:'Rainbow',fond:'rainbows',art:['~3 M4.500 18.500a7.500 9 0 0 1 15 0','~3 M7.300 18.500a4.700 6.200 0 0 1 9.400 0','~3 M10 18.500a2 3.300 0 0 1 4 0']},
 {name:'Bear',fond:'bears',art:['M4.500 3.500a3.500 3.500 0 0 1 4.300 1.200 12 12 0 0 1 6.400 0 3.500 3.500 0 1 1 4.400 5.300c2.500 6-1.600 11-7.600 11S2 16 4.400 10a3.500 3.500 0 0 1 .1-6.500Z','M16 15.500a4 3.500 0 1 1-8 0 4 3.500 0 0 1 8 0Z','M9 10.500a1.200 1.200 0 1 1-2.400 0 1.200 1.200 0 0 1 2.400 0ZM17.400 10.500a1.200 1.200 0 1 1-2.400 0 1.200 1.200 0 0 1 2.400 0ZM10.500 13.500h3L12 15.500Z']},
 {name:'Ice cream',fond:'ice cream',art:['M6 11.500a6 6.500 0 1 1 12 0c0 2.500-12 2.500-12 0Z','M7 12.500h10L12 21.500Z','M13.800 4.500a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0ZM8.500 9.500l2-1 .4 1-2 1ZM13.500 9l1.700 1.200-.6.900-1.700-1.200Z']},
 {name:'Cupcake',fond:'cupcakes',art:['M5 12c-2-3 1-5 2.500-5C8 4 16 4 16.500 7c1.500 0 4.500 2 2.500 5Z','M5.500 12.500h13L16.500 21h-9Z','M13.700 4.200a1.700 1.700 0 1 1-3.400 0 1.700 1.700 0 0 1 3.400 0ZM9 13.500l.8 6.500h1l-.5-6.500ZM14 13.500l-.5 6.500h1l.8-6.500Z']},
 {name:'Rocket',fond:'rockets',art:['M12 2.500c4 3 5 8 4 14H8c-1-6 0-11 4-14Z','M8 11l-4 5v3l4.500-2.500ZM16 11l4 5v3l-4.500-2.500ZM14 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z','M9.500 17h5L12 22Z']},
 {name:'Smiling daisy',fond:'daisies',art:['M12 3l2 3.300L17.500 4l.3 4L21.500 9l-2 3 2 3-3.700 1-.3 4-3.500-2.300L12 21l-2-3.300L6.500 20l-.3-4L2.500 15l2-3-2-3 3.700-1 .3-4L10 6.300Z','M16.500 12a4.500 4.500 0 1 1-9 0 4.500 4.500 0 0 1 9 0Z','M11 11.500a.9 1.100 0 1 1-1.800 0 .9 1.100 0 0 1 1.800 0ZM14.800 11.500a.9 1.100 0 1 1-1.800 0 .9 1.100 0 0 1 1.800 0ZM10.300 13.500h3.400c0 2-3.400 2-3.400 0Z']},
 {name:'Candle',fond:'candlelight',art:['M8 11.500h8v9H8Z','M12 2c2.500 3 3.200 4.200 3.200 5.600a3.200 3.200 0 0 1-6.400 0C8.800 6.200 9.500 5 12 2Z','M4 19.500h16c0 2.200-2 3-3.500 3h-9c-1.500 0-3.500-.8-3.500-3Z']},
 {name:'Marigold',fond:'marigolds',art:['M20.2 12A2.4 2.4 0 0 1 19.1 16.1A2.4 2.4 0 0 1 16.1 19.1A2.4 2.4 0 0 1 12 20.2A2.4 2.4 0 0 1 7.9 19.1A2.4 2.4 0 0 1 4.9 16.1A2.4 2.4 0 0 1 3.8 12A2.4 2.4 0 0 1 4.9 7.9A2.4 2.4 0 0 1 7.9 4.9A2.4 2.4 0 0 1 12 3.8A2.4 2.4 0 0 1 16.1 4.9A2.4 2.4 0 0 1 19.1 7.9A2.4 2.4 0 0 1 20.2 12Z','M17.1 13A2 2 0 0 1 15.2 16.1A2 2 0 0 1 11.9 17.2A2 2 0 0 1 8.6 15.9A2 2 0 0 1 6.9 12.8A2 2 0 0 1 7.6 9.3A2 2 0 0 1 10.3 7.1A2 2 0 0 1 13.9 7.2A2 2 0 0 1 16.6 9.5A2 2 0 0 1 17.1 13Z','M14.4 12A1.3 1.3 0 0 1 13.2 14.1A1.3 1.3 0 0 1 10.8 14.1A1.3 1.3 0 0 1 9.6 12A1.3 1.3 0 0 1 10.8 9.9A1.3 1.3 0 0 1 13.2 9.9A1.3 1.3 0 0 1 14.4 12Z']},
 {name:'Paper lantern',fond:'paper lanterns',art:['M12 4.500c6 0 9 3.200 9 7s-3 7-9 7-9-3.200-9-7 3-7 9-7Z','M8.500 2.500h7V5h-7ZM8.500 18h7v2.300h-7ZM11 20.300h2V24h-2Z','~1.100 M12 5.500v12M8 6c-2.200 3-2.200 8 0 11M16 6c2.200 3 2.200 8 0 11']},
 {name:'Open hand',fond:'holding hands',art:['M8.8 13.6A1.6 1.6 0 0 1 5.6 14.4L4 7.6A1.6 1.6 0 0 1 7.2 6.8ZM12 12.9A1.6 1.6 0 0 1 8.8 13.1L8.2 3.9A1.6 1.6 0 0 1 11.4 3.7ZM15.4 13.1A1.6 1.6 0 0 1 12.2 12.9L12.8 3.7A1.6 1.6 0 0 1 16 3.9ZM18.4 14.3A1.5 1.5 0 0 1 15.4 13.7L17.1 6.3A1.5 1.5 0 0 1 20.1 6.9ZM9.1 16.4A1.6 1.6 0 0 1 6.9 18.6L2.3 13.9A1.6 1.6 0 0 1 4.5 11.7ZM5.700 12h12.800v4.500c0 4-2.700 6-6.200 6s-6.600-2.500-6.600-6Z','M12.2 19.3C7.7 16.3 8.9 13.3 12.2 15.1C15.5 13.3 16.7 16.3 12.2 19.3Z']},
 {name:'Wheat',fond:'fields of wheat',art:['M8.1 8.8A1.5 2.9 -32 1 1 10.7 7.2A1.5 2.9 -32 1 1 8.1 8.8ZM13.3 7.2A1.5 2.9 32 1 1 15.9 8.8A1.5 2.9 32 1 1 13.3 7.2ZM8.1 12.8A1.5 2.9 -32 1 1 10.7 11.2A1.5 2.9 -32 1 1 8.1 12.8ZM13.3 11.2A1.5 2.9 32 1 1 15.9 12.8A1.5 2.9 32 1 1 13.3 11.2ZM8.1 16.8A1.5 2.9 -32 1 1 10.7 15.2A1.5 2.9 -32 1 1 8.1 16.8ZM13.3 15.2A1.5 2.9 32 1 1 15.9 16.8A1.5 2.9 32 1 1 13.3 15.2ZM10.5 4.6A1.5 2.9 0 1 1 13.5 4.6A1.5 2.9 0 1 1 10.5 4.6Z','~1.500 M12 23V7']},
 {name:'Shooting star',fond:'shooting stars',art:['M12.1 9.3L11.4 14.1L15.4 16.9L10.7 17.7L9.3 22.4L7.1 18.1L2.2 18.2L5.6 14.8L3.9 10.2L8.3 12.3Z','~2 M14.500 9.500 21.500 2.500M17.500 14l4-4M10 6.500l4-4']},
 {name:'Open book',fond:'stories',art:['M12 6.500C9.500 4.500 6 4 2.500 4.500V19c3.500-.5 7 0 9.500 2 2.500-2 6-2.500 9.500-2V4.500C18 4 14.500 4.500 12 6.500Z','~1.200 M12 6.500V21M5.200 8.500c1.700 0 3.200.3 4.300.9M5.200 12c1.700 0 3.200.3 4.300.9M5.200 15.500c1.700 0 3.200.3 4.300.9M18.800 8.500c-1.700 0-3.200.3-4.300.9M18.800 12c-1.700 0-3.200.3-4.300.9M18.800 15.500c-1.700 0-3.200.3-4.300.9']},
 {name:'Transgender symbol',fond:'being themself',art:['~2.200 M16.300 12.500a4.300 4.300 0 1 1-8.600 0 4.300 4.300 0 0 1 8.600 0ZM12 17v5.500M9 20h6M15.200 9.300 20 4.500M16.300 3.800H20.700V8.200M8.800 9.300 4 4.500M3.300 8.200V3.800H7.700M4.800 9.300 8.200 5.900']},
 {name:'Infinity',fond:'many kinds of minds',art:['~3.200 M12 12C10 8.500 8.600 7.500 7 7.500a4.500 4.500 0 0 0 0 9c1.600 0 3-1 5-4.500','~3.200 M12 12c2-3.500 3.400-4.500 5-4.500a4.500 4.500 0 0 1 0 9c-1.600 0-3-1-5-4.500']},
 {name:'Kite',fond:'kites',art:['M14 1.500 21 8.500 10.500 17.500 6.500 5.500Z','M14 1.500 12.700 9.500 21 8.500ZM12.700 9.500 10.500 17.500 6.500 5.500Z','~1.500 M10.500 17.500c-.5 3-3 1-4 3s-2.500 1.500-4 1.500M8.500 18.500l-1.500 3.200M5 19.500l.5 3.300']},
 {name:'Drum',fond:'drums',art:['M3 8v8.500c0 3 4 5 9 5s9-2 9-5V8Z','M21 8c0 2.500-4 4.300-9 4.300S3 10.500 3 8s4-4.300 9-4.300S21 5.500 21 8Z','~1.300 M3.500 11.500 7 20l5-7 5 7 3.500-8.500']},
 {name:'Feather',fond:'feathers',art:['M21 2.500C11.500 2.500 5 8 5.500 17.500 15 18 21 12 21 2.500Z','~1.500 M2.500 21.500 17 7M9.500 14.500V9.500M9.500 14.500h5M13 11V7M13 11h4']},
 {name:'Speech bubble',fond:'a good chat',art:['M12 3.500c5.700 0 9.700 3 9.700 7.500s-4 7.500-9.700 7.500c-1 0-2-.1-3-.3L4.200 21.500 5 16.800C3.200 15.500 2.300 13.500 2.300 11c0-4.500 4-7.500 9.700-7.500Z','M6.2 11A1.3 1.3 0 1 1 8.8 11A1.3 1.3 0 1 1 6.2 11ZM10.7 11A1.3 1.3 0 1 1 13.3 11A1.3 1.3 0 1 1 10.7 11ZM15.2 11A1.3 1.3 0 1 1 17.8 11A1.3 1.3 0 1 1 15.2 11Z']},
 {name:'Tree',fond:'trees',art:['M10.300 13h3.400l1 9.500H9.300Z','M12 1.500a5 5 0 0 1 4.800 3.400 5.200 5.200 0 0 1 1 10.100c-1.600.8-3.500.5-5.800.5s-4.200.3-5.800-.5a5.200 5.200 0 0 1 1-10.100A5 5 0 0 1 12 1.500Z','M7.4 10.5A1.1 1.1 0 1 1 9.6 10.5A1.1 1.1 0 1 1 7.4 10.5ZM11.4 6A1.1 1.1 0 1 1 13.6 6A1.1 1.1 0 1 1 11.4 6ZM14.4 11A1.1 1.1 0 1 1 16.6 11A1.1 1.1 0 1 1 14.4 11Z']},
 {name:'Shell',fond:'the seaside',art:['M12 20.500 3.800 14C1 7.500 6.500 2.500 12 2.500S23 7.500 20.200 14ZM8.500 18.500h7l1.500 3.500H7Z','~1.300 M12 19.500V4M10.500 19 6.500 5.500M13.500 19l4-13.500M9.500 18.500 3.500 10M14.500 18.500l6-8.500']},
 {name:'Sun and moon',fond:'sun and moon alike',art:['M12 5.500a6.500 6.500 0 0 0 0 13Z','M12 5.500a6.500 6.500 0 0 1 0 13c2.300-1.800 3.400-4 3.400-6.500S14.300 7.300 12 5.500Z','~1.800 M4 12H1.800M6.300 6.300 4.600 4.600M6.300 17.700l-1.700 1.700M11 3.500V1.500M11 20.500v2']},
 {name:'Sprout',fond:'small green things',art:['~2 M12 22.500V13','M12.500 13C12 7.500 15.500 3.500 22 3.500c0 6.500-3.500 9.700-9.500 9.500ZM11.500 15.500C11.500 10.500 8.500 7.500 2 7.500c0 5.500 3.500 8.500 9.500 8Z']},
 {name:'House',fond:'home',art:['M4.800 10.500h14.400v11.500H4.800Z','M12 2 22.500 11.500l-1.600 1.800H3.100L1.500 11.500Z','M10 22v-5a2 2 0 0 1 4 0v5Z']},
 {name:'Snowflake',fond:'snow',art:['~1.900 M12 12L12 2M14.6 3.2L12 5.8L9.4 3.2M12 12L20.7 7M20.9 9.9L17.4 8.9L18.3 5.3M12 12L20.7 17M18.3 18.7L17.4 15.1L20.9 14.1M12 12L12 22M9.4 20.8L12 18.2L14.6 20.8M12 12L3.3 17M3.1 14.1L6.6 15.1L5.7 18.7M12 12L3.3 7M5.7 5.3L6.6 8.9L3.1 9.9']},
 {name:'Dove',fond:'peace',art:['M1.800 10.200 5 8.200C6 6 8.800 5.500 10.500 7.200L12.500 1.500c3.200 1.200 5 4.300 4.500 8l5.200.8c-.8 4.200-4.400 7.700-9.200 7.700L9.500 22l-1-4.200C5.300 17 4 14 4.800 11Z','M12.500 1.500c3.200 1.200 5 4.300 4.500 8-2 1.500-4.500 1.700-6.500 1 .8-3 1.200-5.500 2-9Z','M5.8 8.8A0.8 0.8 0 1 1 7.4 8.8A0.8 0.8 0 1 1 5.8 8.8Z']},
 {name:'Campfire',fond:'campfires',art:['M12 1.500c1 4 6.300 6.500 6.300 11.500a6.300 6.300 0 0 1-12.600 0c0-2.200 1-3.700 2.200-4.800 0 2 .9 2.800 2 2.800 1.100-2.500-.6-5.200 2.100-9.500Z','M12.300 10c.5 2 3 3 3 5.500a3.200 3.200 0 0 1-6.500 0c0-1.300.7-2 1.300-2.500.3 1 .8 1.200 1.300 1 .4-1.200.2-2.500.9-4Z','~2.800 M4 21.500l16-3.500M4 18l16 3.500']},
 {name:'Wave',fond:'the sea',art:['M1.800 21V14C3.500 6.500 9 3 14.500 4c4.500.9 7.200 4.300 6.500 8-1.300-2.300-3.500-3.300-5.500-2.700-3 .8-3.200 5 .2 6.500 2 .8 4.500.7 6.500.2v5Z','~1.500 M5 15c1-4.500 4-7.500 8.500-7.700M4.500 19c3-1.500 6 1 9 0M8 13.500c.7-1.700 1.700-2.800 3-3.500']},
 {name:'Linked rings',fond:'being together',art:['~2.600 M14.200 12a5.600 5.600 0 1 1-11.200 0 5.600 5.600 0 0 1 11.200 0Z','~2.600 M21 12a5.600 5.600 0 1 1-11.200 0 5.600 5.600 0 0 1 11.200 0Z']},
 {name:'Turtle',fond:'turtles',art:['M9.8 3.8A2.2 2.8 0 1 1 14.2 3.8A2.2 2.8 0 1 1 9.8 3.8ZM3.8 9.1A1.9 3.7 -52 1 1 6.2 6.1A1.9 3.7 -52 1 1 3.8 9.1ZM17.8 6.1A1.9 3.7 52 1 1 20.2 9.1A1.9 3.7 52 1 1 17.8 6.1ZM5.1 17.6A1.6 2.8 40 1 1 7.5 19.6A1.6 2.8 40 1 1 5.1 17.6ZM16.5 19.6A1.6 2.8 -40 1 1 18.9 17.6A1.6 2.8 -40 1 1 16.5 19.6Z','M5.7 13A6.3 7.6 0 1 1 18.3 13A6.3 7.6 0 1 1 5.7 13Z','M12 8L15.2 10.3L15.2 14.6L12 17L8.8 14.6L8.8 10.3Z']},
 {name:'Lotus',fond:'lotus ponds',art:['M2 11c4 0 8 3 10 9-5 1.500-10-2-10-9ZM22 11c-4 0-8 3-10 9 5 1.500 10-2 10-9Z','M5 6c4 1.500 6.500 6.500 7 14C7 18.500 4 12 5 6ZM19 6c-4 1.500-6.500 6.500-7 14 5-1.500 8-8 7-14Z','M12 2.500c3.800 4.500 3.800 12 0 17.500-3.800-5.500-3.800-13 0-17.500Z']},
 {name:'Doughnut',fond:'doughnuts',art:['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z','M19.6 12A2.6 2.6 0 0 1 18.1 16.5A2.6 2.6 0 0 1 14.3 19.2A2.6 2.6 0 0 1 9.7 19.2A2.6 2.6 0 0 1 5.9 16.5A2.6 2.6 0 0 1 4.4 12A2.6 2.6 0 0 1 5.9 7.5A2.6 2.6 0 0 1 9.7 4.8A2.6 2.6 0 0 1 14.3 4.8A2.6 2.6 0 0 1 18.1 7.5A2.6 2.6 0 0 1 19.6 12ZM15.500 12a3.500 3.500 0 1 0-7 0 3.500 3.500 0 0 0 7 0Z','~1.300 M7 8.500l1.200-1M11.500 5.500h1.500M16.500 8l1 1.200M18 13l-.4 1.500M14.500 17.500l-1.500.5M8.500 17l-1.300-1M5.700 12.500v-1.500']},
 {name:'Apple',fond:'apples',art:['M12 7.500C9 5.500 3.200 6.500 3.200 12.800S7.800 22 10 22c1 0 1-.5 2-.5s1 .5 2 .5c2.200 0 6.800-3 6.800-9.200S15 5.500 12 7.500Z','M12.500 5.500c0-3 2-4.500 5.200-4.500 0 3.200-2 5-5.200 4.500Z','~1.500 M12 8c0-2-.5-3.500-1.500-4.500']},
 {name:'Wheelchair',fond:'everyone getting in',art:['~2.300 M9 8.500v6.500h6.200l3 6H21M9 11h5','M6.8 4A2.2 2.2 0 1 1 11.2 4A2.2 2.2 0 1 1 6.8 4ZM17.8 9.2C13.3 6.2 14.5 3.2 17.8 5C21.1 3.2 22.3 6.2 17.8 9.2Z','~2.100 M6.400 11.600a5.700 5.700 0 1 0 8 7.200']},
 {name:'Cup',fond:'a warm cup',art:['M3.500 9h14v5.500a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6Z','~2.200 M17.500 11h1a2.700 2.700 0 0 1 0 5.400H17M3 22.500h15','~1.700 M8 6.500c-1.600-2 1.600-2.500 0-4.700M13 6.500c-1.600-2 1.600-2.500 0-4.700']}
];
const stencils=[...patterns,...emblems],firstEmblem=patterns.length,mostLayers=16;
// A layer as a drawing.
const layerArt=({stencil,colours})=>`<svg class="art" viewBox="0 0 24 24" aria-hidden="true">${stencils[stencil].art.map((path,i)=>{
 const [,wide,line]=/^(?:~([\d.]+) )?(.*)$/.exec(path);
 return `<path d="${line}" ${wide?`style="stroke:${colours[i]};stroke-width:${wide}"`:`style="fill:${colours[i]};stroke:none"`}/>`
}).join('')}</svg>`;
// What the other parts of a piece are called, where it has any.
const partsOf={11:['Hair','Hat'],15:['Ribbon'],16:['Cap'],17:['Stalk'],22:['Cup'],24:['Ears'],26:['Wings']};
const plainLayer={stencil:0,colours:['#ff5fa8','#ffd84a','#4ad8ff'],part:0,stuck:0,spread:0,size:.5,turn:0,across:0,up:0};
// Colours that go together. Flags lend theirs as well.
const palettes=[['#ff5fa8','#ffd84a','#4ad8ff'],['#ff7a59','#ffe3b3','#2f8f83'],['#8f6bff','#ffb3e6','#fff4e0'],['#13304a','#4ad8ff','#f6fbff'],['#ff3b3b','#fff4e0','#15131f'],['#7ed957','#fff06b','#ff8fc6'],
 ['#ffb84d','#e4572e','#4a2c5e'],['#00b8a9','#f8f3d4','#f6416c'],['#5b2a86','#9ac6c5','#f7e7a9'],['#ff9ecb','#b9f0ff','#fffbe0'],['#2b2d42','#ffd6e8','#ef233c'],['#3ddc97','#22577a','#fffa9e']];
const paletteNames=palettes.map((_,i)=>''+i);
// What a piece wears by itself: nothing, one thing, or a whole composition.
const outfits=new Map(),patternNames=patterns.slice(1).map(p=>p.name),emblemNames=emblems.map(e=>e.name);
function dealtLayers(p){
 const {look,kind,day}=p;
 if(kind===tombKind)return [];
 const who=personOf(p);
 if(who)return who.layers;
 const key=look+'/'+kind+'/'+day;
 if(outfits.has(key))return outfits.get(key);
 const roll=rolls(look,101),list=[],colours=palettes[drawnOf(paletteNames,roll(),day,'palette ')],faces=living.includes(kind),much=roll()/rising('dress',day,.85,1.25)*(kind===bombKind?.46:1),stuck=rising('stickers',day,.35,.8);
 const mixed=()=>{const at=Math.floor(roll()*3);return [0,1,2].map(i=>colours[(at+i)%3])};
 const lay=layer=>list.push({...plainLayer,colours:mixed(),turn:roll()<.5?0:Math.round(360*roll()-180),...layer});
 const pattern=()=>lay({stencil:1+drawnOf(patternNames,roll(),day,'pattern '),size:.35+.4*roll(),part:kind in partsOf&&roll()<.3?1:0,stuck:+(roll()<.4*stuck&&!faces)});
 const emblem=spread=>lay({stencil:firstEmblem+drawnOf(emblemNames,roll(),day,'emblem '),size:spread?.3+.12*roll():faces?.18+.12*roll():.4+.2*roll(),spread,up:faces?.55:0,across:.3*roll()-.15,stuck:+(roll()<stuck),turn:Math.round(50*roll()-25),part:1});
 if(much<.55){
  if(much>.41)pattern();
  else if(much>.28)emblem(1);
  else{
   if(kind in partsOf&&roll()<.7)lay({part:2,colours:mixed()});
   if(roll()<.5)lay({part:1,colours:mixed()});
   pattern();
   if(much<.15)pattern();
   if(roll()<.75)emblem(+(roll()<.7))
  }
 }
 outfits.set(key,list);
 return list
}
const layersOf=p=>p.layers??dealtLayers(p);
// Every emblem, 8 across: one colour in each of red, green and blue, and how far
// a sticker of it reaches in alpha.
const stencilSide=128;
function stencilSheet(){
 const w=8*stencilSide,h=Math.ceil(emblems.length/8)*stencilSide,data=new Uint8Array(4*w*h);
 const canvas=Object.assign(document.createElement('canvas'),{width:w,height:h}),to=canvas.getContext('2d',{willReadFrequently:true});
 const draw=(path,fat)=>{
  const [,wide,line]=/^(?:~([\d.]+) )?(.*)$/.exec(path),shape=new Path2D(line);
  to.lineWidth=(+wide||0)+fat;
  if(!wide)to.fill(shape);
  if(wide||fat)to.stroke(shape)
 };
 for(let c=0;c<4;c++){
  to.setTransform(1,0,0,1,0,0);to.fillStyle='#000';to.fillRect(0,0,w,h);
  to.lineCap=to.lineJoin='round';
  emblems.forEach(({art},n)=>{
   const by=stencilSide/27;
   to.setTransform(by,0,0,by,n%8*stencilSide+1.5*by,(n>>3)*stencilSide+1.5*by);
   to.fillStyle=to.strokeStyle='#fff';
   // Seen through the one above, a colour would show at its edge.
   if(c<3){if(art[c])draw(art[c],0)}
   else for(const path of art)draw(path,2.4)
  });
  const seen=to.getImageData(0,0,w,h).data;
  for(let k=0;k<data.length;k+=4)data[k+c]=seen[k]
 }
 return [w,h,data]
}
// Two texels a layer, then the colour they throw on what is near.
const layerRows=2*mostLayers+2+mingleRows,partBit=128,stuckBit=512,spreadBit=1024,pastBit=2048,borneBit=16384,ownBit=32768;
const packed=hex=>parseInt(hex.slice(1),16);
function packLayers(list,mix,node,flown,table,i,across){
 const fur=node?furIn(mix):null;
 const at=(row,...v)=>table.set(v,4*(row*across+i)),light=mix?[...[1,3,5].map(c=>(parseInt(mix.ink.slice(c,c+2),16)/255)**2.2),mix.much]:[0,0,0,0];
 at(2*mostLayers+1,mix?(fur??mix).kind:-1,node?flown+16*!!fur?.even:mix?.much??0,mix?packed((fur??mix).ink):0,node);
 list.forEach(({stencil,colours,part,stuck,spread,size,turn,across:x,up,past=0,borne=0,own},j)=>{
  const inks=stencils[stencil].art.length;
  at(2*j,...colours.map((_,n)=>packed(colours[n<inks?n:0])),stencil+partBit*part+stuckBit*stuck+spreadBit*spread+pastBit*past+borneBit*borne+ownBit*(own??j));
  at(2*j+1,size,turn*Math.PI/180,x,up);
  // How much of the piece it covers, about.
  const share=(borne?mix?.much??1:1)*(part===2?.3:1)*(stencil===0?1:stencil<firstEmblem?.55:spread?.35:.15);
  for(let c=0;c<3;c++){
   let mean=0;for(let n=0;n<inks;n++)mean+=(parseInt(colours[n].slice(1+2*c,3+2*c),16)/255)**2.2/inks;
   light[c]+=(mean-light[c])*(light[3]?share/(share+light[3]*(1-share)):1)
  }
  light[3]+=(1-light[3])*share
 });
 at(2*mostLayers,...light)
}
