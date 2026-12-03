/* ==========================================================================
   WILD WONDERS — Science Topic Explorer  (script.js)
   --------------------------------------------------------------------------
   Vanilla JavaScript. No libraries, no network requests, no accounts.

   Table of contents
     1. Content            categories + 12 topics (summaries, facts, quizzes)
     2. State & storage    safe localStorage (reading level + quiz progress)
     3. Helpers            tiny DOM builder, toast, shuffle
     4. Narrator           Read Aloud (Web Speech API) with Pause / Stop
     5. Illustration       labeled SVG picture for each topic
     6. Views              catalog · topic page · quiz · dashboard · safety
     7. Router & boot      hash routing (#/, #/topic/<id>, #/dashboard, #/safety)

   User-story map
     Feature 1  viewCatalog()      filters + case-insensitive search + empty state
     Feature 2  viewTopic()        summary, facts, labeled image, level toggle, Read Aloud
     Feature 3  buildQuiz()        5 questions, instant feedback, 80% badge
     Feature 4  viewDashboard()    completed topics, scores, badges (persisted)
     Feature 5  viewSafety()       plain-language safety promises
   ========================================================================== */

(() => {
  'use strict';

  /* ========================================================================
     1. CONTENT
     ====================================================================== */

  const CATEGORIES = ['Space', 'Earth & Nature', 'Animals', 'Human Body'];
  const LEVELS = {
    kid:  { label: 'Kid-Friendly', ages: '7–11' },
    teen: { label: 'Teen',         ages: '12–16' },
  };
  const PASS_RATIO = 0.8;          // 80% (4 of 5) earns the topic badge
  const QUIZ_LENGTH = 5;

  /**
   * Each topic:
   *   audience  'kid' | 'teen' | 'both'   (used by the catalog level filter)
   *   summary / facts  are written once per reading level
   *   labels    3 parts shown on the labeled illustration
   *   quiz      exactly 5 multiple-choice questions { q, options[4], answer, explain }
   */
  const TOPICS = [
    /* ------------------------------- SPACE ------------------------------ */
    {
      id: 'black-holes', title: 'Black Holes', category: 'Space', emoji: '🕳️', audience: 'teen',
      keywords: ['gravity', 'star', 'galaxy', 'event horizon', 'space', 'collapse'],
      summary: {
        kid: 'A black hole is a place in space where gravity is so strong that nothing can escape, not even light. Some form when giant stars run out of fuel and collapse.',
        teen: 'A black hole is a region of spacetime where gravity is so intense that nothing, not even light, can escape once it crosses the event horizon. Many form when massive stars exhaust their fuel and their cores collapse.',
      },
      facts: {
        kid: [
          'Black holes are invisible, but we can spot them by how they pull on nearby stars and gas.',
          'The edge you can never come back from is called the event horizon.',
          'There is a gigantic black hole in the middle of our own Milky Way galaxy.',
        ],
        teen: [
          'In 2019, the Event Horizon Telescope released the first image of a black hole’s shadow, in the galaxy M87.',
          'Near a black hole, time runs slower compared with clocks far away, because gravity is so strong.',
          'Sagittarius A*, at the heart of the Milky Way, has a mass of about 4 million Suns.',
        ],
      },
      labels: ['Event horizon', 'Accretion disc', 'Singularity'],
      caption: 'A black hole and the glowing disc of gas that swirls around it.',
      quiz: [
        { q: 'What is the “point of no return” around a black hole called?', options: ['Event horizon', 'Crater rim', 'Solar edge', 'Orbit ring'], answer: 0,
          explain: 'The event horizon is the boundary where gravity is so strong that nothing, not even light, can get back out.' },
        { q: 'Can light escape from inside a black hole?', options: ['Yes, but slowly', 'No, not even light can escape', 'Only blue light can', 'Only when it spins'], answer: 1,
          explain: 'Once inside the event horizon, even light cannot escape. That is why black holes look black.' },
        { q: 'How do scientists find black holes?', options: ['They glow brightly', 'By how they pull on nearby stars and gas', 'By listening for their engines', 'They never find them'], answer: 1,
          explain: 'Black holes are invisible, so scientists watch how they affect the stars and gas around them.' },
        { q: 'Where is a giant black hole found in our galaxy?', options: ['Near Earth', 'Inside the Sun', 'At the center of the Milky Way', 'Beyond the Moon'], answer: 2,
          explain: 'Sagittarius A* sits at the center of the Milky Way and weighs about 4 million Suns.' },
        { q: 'What kind of object can collapse to form a black hole?', options: ['A small rock', 'A massive star', 'A comet', 'A moon'], answer: 1,
          explain: 'When a very massive star runs out of fuel, its core can collapse into a black hole.' },
      ],
    },
    {
      id: 'the-sun', title: 'The Sun', category: 'Space', emoji: '☀️', audience: 'both',
      keywords: ['star', 'solar', 'light', 'heat', 'fusion', 'corona', 'space'],
      summary: {
        kid: 'The Sun is a giant ball of hot, glowing gas. It gives Earth light and warmth, so plants, animals and people can live.',
        teen: 'The Sun is a G-type star that fuses hydrogen into helium in its core. That energy powers the climate, weather and nearly all life on Earth.',
      },
      facts: {
        kid: [
          'More than one million Earths could fit inside the Sun.',
          'Sunlight takes about 8 minutes to travel to Earth.',
          'Never look straight at the Sun. It can hurt your eyes!',
        ],
        teen: [
          'The Sun’s core is around 15 million °C, hot enough for nuclear fusion.',
          'The Sun holds about 99.86% of all the mass in the Solar System.',
          'The Sun’s surface is about 5,500 °C, but its outer atmosphere, the corona, is far hotter.',
        ],
      },
      labels: ['Core', 'Surface (photosphere)', 'Corona'],
      caption: 'The layers of the Sun, from the fusion core to the glowing corona.',
      quiz: [
        { q: 'What two things does the Sun give Earth?', options: ['Light and heat', 'Rain and snow', 'Sound and air', 'Tides and wind'], answer: 0,
          explain: 'Sunlight and warmth power plants, weather and life on Earth.' },
        { q: 'About how long does sunlight take to reach Earth?', options: ['1 second', '8 minutes', '8 hours', '8 days'], answer: 1,
          explain: 'Light travels so fast that the trip from the Sun takes only about 8 minutes.' },
        { q: 'What is the Sun mostly made of?', options: ['Rock and metal', 'Water and ice', 'Hydrogen and helium', 'Oxygen and nitrogen'], answer: 2,
          explain: 'The Sun is mostly hydrogen, with helium making up most of the rest.' },
        { q: 'What process in the Sun’s core releases its energy?', options: ['Burning wood', 'Nuclear fusion', 'Melting ice', 'Static electricity'], answer: 1,
          explain: 'In nuclear fusion, hydrogen atoms join to make helium and release huge amounts of energy.' },
        { q: 'What is the Sun’s outer atmosphere called?', options: ['Crust', 'Corona', 'Mantle', 'Ozone'], answer: 1,
          explain: 'The corona is the Sun’s outer atmosphere. It is mysteriously hotter than the Sun’s surface.' },
      ],
    },
    {
      id: 'the-moon', title: 'The Moon', category: 'Space', emoji: '🌙', audience: 'kid',
      keywords: ['lunar', 'tides', 'apollo', 'craters', 'satellite', 'phases', 'space'],
      summary: {
        kid: 'The Moon is Earth’s natural satellite. It circles our planet about once a month and shines by reflecting sunlight.',
        teen: 'The Moon is Earth’s only natural satellite, probably formed from debris after a Mars-sized body hit the early Earth. It is tidally locked, so we always see the same side.',
      },
      facts: {
        kid: [
          'The Moon has almost no air, so there is no wind or weather there.',
          'Twelve astronauts have walked on the Moon.',
          'The Moon seems to change shape because we see different amounts of its sunny side.',
        ],
        teen: [
          'The Moon drifts away from Earth by about 3.8 centimetres every year.',
          'The Moon’s gravity is the main cause of ocean tides on Earth.',
          'Apollo 11 landed the first humans on the Moon in 1969.',
        ],
      },
      labels: ['Craters', 'Maria (dark plains)', 'Highlands'],
      caption: 'The near side of the Moon, with its dark plains and bright, cratered highlands.',
      quiz: [
        { q: 'Why does the Moon shine?', options: ['It makes its own light', 'It reflects sunlight', 'It is covered in lava', 'It glows from starlight only'], answer: 1,
          explain: 'The Moon does not make light. It reflects light from the Sun.' },
        { q: 'Who was the first person to walk on the Moon?', options: ['Buzz Aldrin', 'Yuri Gagarin', 'Neil Armstrong', 'John Glenn'], answer: 2,
          explain: 'Neil Armstrong stepped onto the Moon on Apollo 11 in 1969.' },
        { q: 'What does the Moon’s gravity help cause on Earth?', options: ['Earthquakes', 'Ocean tides', 'Thunderstorms', 'Rainbows'], answer: 1,
          explain: 'The Moon’s pull on the oceans creates the rise and fall of the tides.' },
        { q: 'Does the Moon have air you can breathe?', options: ['Yes, lots', 'Yes, a little', 'No, it has almost no atmosphere', 'Only at night'], answer: 2,
          explain: 'The Moon has almost no atmosphere, so astronauts need spacesuits with their own air.' },
        { q: 'About how long does the Moon take to go around Earth?', options: ['About a day', 'About a week', 'About a month', 'About a year'], answer: 2,
          explain: 'The Moon orbits Earth about once a month, which is where the word “month” comes from.' },
      ],
    },

    /* ----------------------------- ANIMALS ------------------------------ */
    {
      id: 'octopus', title: 'The Octopus', category: 'Animals', emoji: '🐙', audience: 'both',
      keywords: ['ocean', 'sea', 'ink', 'camouflage', 'cephalopod', 'tentacles', 'arms'],
      summary: {
        kid: 'An octopus is a clever sea animal with eight arms and no bones. It can squeeze through tiny gaps and change its color!',
        teen: 'Octopuses are soft-bodied cephalopods famous for problem-solving, camouflage and a nervous system spread through their arms.',
      },
      facts: {
        kid: [
          'An octopus has three hearts.',
          'It can change color to hide from enemies.',
          'Octopuses squirt dark ink to escape from danger.',
        ],
        teen: [
          'Two hearts pump blood through the gills, and a third pumps it around the body.',
          'Their blood is blue because it uses copper-based hemocyanin to carry oxygen.',
          'About two-thirds of an octopus’s neurons are in its arms, not its head.',
        ],
      },
      labels: ['Arms', 'Mantle', 'Siphon'],
      caption: 'An octopus and the body parts it uses to swim, hide and hunt.',
      quiz: [
        { q: 'How many hearts does an octopus have?', options: ['1', '2', '3', '8'], answer: 2,
          explain: 'Octopuses have three hearts: two for the gills and one for the rest of the body.' },
        { q: 'What color is an octopus’s blood?', options: ['Red', 'Blue', 'Green', 'Clear'], answer: 1,
          explain: 'Their blood is blue because it carries oxygen with a copper-based molecule.' },
        { q: 'Which is a way an octopus escapes danger?', options: ['Squirting ink', 'Roaring loudly', 'Digging tunnels', 'Flying away'], answer: 0,
          explain: 'An octopus squirts a cloud of ink to confuse enemies while it escapes.' },
        { q: 'What do octopuses NOT have?', options: ['Arms', 'Eyes', 'Bones', 'Skin'], answer: 2,
          explain: 'Octopuses have no bones, which is why they can squeeze through tiny spaces.' },
        { q: 'How many arms does an octopus have?', options: ['6', '8', '10', '12'], answer: 1,
          explain: 'The name octopus even hints at “eight”: it has eight arms.' },
      ],
    },
    {
      id: 'honeybees', title: 'Honeybees', category: 'Animals', emoji: '🐝', audience: 'both',
      keywords: ['bee', 'honey', 'pollen', 'insect', 'hive', 'pollination', 'flowers'],
      summary: {
        kid: 'Honeybees live in big family groups called colonies. They collect nectar from flowers and turn it into honey.',
        teen: 'Honeybees are social insects. A colony is organized around one queen, thousands of workers and some drones. As pollinators, they help many crops reproduce.',
      },
      facts: {
        kid: [
          'Bees do a wiggly “waggle dance” to tell friends where the flowers are.',
          'One hive can have tens of thousands of bees.',
          'Bees help flowers make seeds and fruit by carrying pollen.',
        ],
        teen: [
          'A worker bee makes only about one-twelfth of a teaspoon of honey in her whole life.',
          'The waggle dance shows the direction (relative to the Sun) and the distance to food.',
          'Pollination by bees and other insects helps produce many of the foods we eat.',
        ],
      },
      labels: ['Wings', 'Antennae', 'Pollen basket'],
      caption: 'A honeybee, with the parts it uses to fly, sense and carry pollen.',
      quiz: [
        { q: 'What do honeybees collect from flowers to make honey?', options: ['Pollen only', 'Nectar', 'Seeds', 'Leaves'], answer: 1,
          explain: 'Bees collect sugary nectar and turn it into honey inside the hive.' },
        { q: 'What is the bees’ special dance called?', options: ['Waggle dance', 'Spin dance', 'Buzz boogie', 'Zigzag stomp'], answer: 0,
          explain: 'The waggle dance tells other bees which way to fly and how far.' },
        { q: 'What do we call a bee family living together?', options: ['Pack', 'Herd', 'Colony', 'Flock'], answer: 2,
          explain: 'A group of bees living together in one hive is called a colony.' },
        { q: 'How do bees help plants make seeds and fruit?', options: ['By watering them', 'By carrying pollen between flowers', 'By eating pests', 'By cutting leaves'], answer: 1,
          explain: 'Moving pollen from flower to flower is called pollination, and it helps plants make seeds and fruit.' },
        { q: 'Which bee lays the eggs in a hive?', options: ['The queen', 'A drone', 'A forager', 'A guard bee'], answer: 0,
          explain: 'The queen is the only bee that lays eggs for the whole colony.' },
      ],
    },
    {
      id: 'blue-whale', title: 'The Blue Whale', category: 'Animals', emoji: '🐋', audience: 'kid',
      keywords: ['whale', 'ocean', 'krill', 'mammal', 'biggest', 'sea', 'baleen'],
      summary: {
        kid: 'The blue whale is the biggest animal known to have ever lived. It is longer than two school buses parked end to end!',
        teen: 'The blue whale, Balaenoptera musculus, is the largest known animal, reaching about 30 metres in length. It feeds almost entirely on krill, filtered from seawater through baleen plates.',
      },
      facts: {
        kid: [
          'A blue whale’s heart is about the size of a small car.',
          'Even though it is huge, it eats tiny shrimp-like animals called krill.',
          'A blue whale’s call is one of the loudest animal sounds and travels far underwater.',
        ],
        teen: [
          'A blue whale can eat several tonnes of krill in a single day during feeding season.',
          'Blue whales are mammals: they breathe air through blowholes and feed their calves milk.',
          'Their low-frequency calls can travel for many kilometres through the ocean.',
        ],
      },
      labels: ['Blowhole', 'Baleen (inside mouth)', 'Fluke (tail)'],
      caption: 'A blue whale, the largest animal on Earth.',
      quiz: [
        { q: 'What do blue whales mostly eat?', options: ['Fish', 'Seals', 'Krill', 'Seaweed'], answer: 2,
          explain: 'Blue whales eat tiny, shrimp-like krill, and lots of them.' },
        { q: 'Is a blue whale a fish or a mammal?', options: ['Fish', 'Mammal', 'Reptile', 'Shark'], answer: 1,
          explain: 'Whales are mammals. They breathe air and feed their babies milk.' },
        { q: 'How does a blue whale breathe?', options: ['Gills', 'Through its skin', 'A blowhole', 'Its tail'], answer: 2,
          explain: 'Whales breathe air through a blowhole on top of their head.' },
        { q: 'What is the largest animal known to have ever lived?', options: ['Megalodon', 'Blue whale', 'Elephant', 'Giant squid'], answer: 1,
          explain: 'The blue whale is larger than any dinosaur we know of.' },
        { q: 'What filters tiny food out of seawater in a blue whale’s mouth?', options: ['Teeth', 'Tusks', 'Baleen', 'Claws'], answer: 2,
          explain: 'Baleen plates work like a giant sieve, trapping krill while the water drains out.' },
      ],
    },

    /* -------------------------- EARTH & NATURE -------------------------- */
    {
      id: 'volcanoes', title: 'Volcanoes', category: 'Earth & Nature', emoji: '🌋', audience: 'both',
      keywords: ['lava', 'magma', 'eruption', 'ash', 'ring of fire', 'mountain', 'earth'],
      summary: {
        kid: 'A volcano is an opening in Earth’s surface where hot melted rock, ash and gas can burst out. Melted rock is called magma underground and lava above ground.',
        teen: 'Volcanoes form where magma rises through the crust, often at plate boundaries or hotspots. How an eruption behaves depends on the magma’s thickness and gas content.',
      },
      facts: {
        kid: [
          'Lava can be hotter than 1,000 °C.',
          'Some volcanoes are hidden under the ocean.',
          'The Hawaiian Islands were built by volcanoes.',
        ],
        teen: [
          'About 75% of the world’s active volcanoes sit along the Pacific “Ring of Fire”.',
          'Magma is only called lava once it reaches the surface.',
          'Measured from the seafloor, Hawaii’s Mauna Kea is taller than Mount Everest.',
        ],
      },
      labels: ['Crater', 'Magma chamber', 'Ash cloud'],
      caption: 'A cross-section of an erupting volcano.',
      quiz: [
        { q: 'What is melted rock called while it is still underground?', options: ['Lava', 'Magma', 'Ash', 'Pumice'], answer: 1,
          explain: 'Underground it is magma. It becomes lava only after it flows out onto the surface.' },
        { q: 'What is melted rock called once it flows out onto the surface?', options: ['Magma', 'Lava', 'Granite', 'Soil'], answer: 1,
          explain: 'Lava is magma that has reached the surface.' },
        { q: 'Which area has about 75% of the world’s active volcanoes?', options: ['Sahara Desert', 'Pacific Ring of Fire', 'Arctic Circle', 'Amazon Basin'], answer: 1,
          explain: 'The Ring of Fire circles the Pacific Ocean and has most of Earth’s active volcanoes and earthquakes.' },
        { q: 'How were the Hawaiian Islands formed?', options: ['By glaciers', 'By meteors', 'By volcanoes', 'By floods'], answer: 2,
          explain: 'Repeated volcanic eruptions piled up lava on the seafloor until it rose above the waves.' },
        { q: 'Besides lava, what else can a volcano release?', options: ['Ash and gas', 'Snow and hail', 'Rain and wind', 'Sand and seashells'], answer: 0,
          explain: 'Eruptions throw out ash and gases as well as lava.' },
      ],
    },
    {
      id: 'rainforests', title: 'Rainforests', category: 'Earth & Nature', emoji: '🌴', audience: 'kid',
      keywords: ['amazon', 'jungle', 'trees', 'canopy', 'tropical', 'plants', 'biodiversity', 'forest'],
      summary: {
        kid: 'Rainforests are warm, wet forests packed with plants and animals. They get lots of rain, so the trees grow tall and green all year.',
        teen: 'Tropical rainforests are biodiverse ecosystems near the equator with heavy rainfall. Their layered structure, from forest floor to tall canopy, supports a huge variety of species.',
      },
      facts: {
        kid: [
          'Rainforests cover a small part of Earth’s land but are home to a huge number of plants and animals.',
          'A rainforest has layers, from the dark forest floor up to the sunny treetops.',
          'The Amazon is the largest rainforest in the world.',
        ],
        teen: [
          'The Amazon rainforest covers more than 5 million square kilometres and spans several countries.',
          'Trees release water vapor from their leaves, which helps create local rainfall.',
          'Scientists have found many medicine ingredients in rainforest plants.',
        ],
      },
      labels: ['Emergent layer', 'Canopy', 'Forest floor'],
      caption: 'The layers of a tropical rainforest.',
      quiz: [
        { q: 'Where are tropical rainforests mostly found?', options: ['Near the equator', 'At the poles', 'In deserts', 'On mountaintops only'], answer: 0,
          explain: 'Rainforests need warmth and rain all year, which is common near the equator.' },
        { q: 'Which is the largest rainforest in the world?', options: ['Congo', 'Amazon', 'Daintree', 'Tongass'], answer: 1,
          explain: 'The Amazon in South America is the largest tropical rainforest.' },
        { q: 'Which layer forms the leafy “roof” of the forest?', options: ['Forest floor', 'Canopy', 'Roots', 'Soil'], answer: 1,
          explain: 'The canopy is the thick layer of leaves and branches high above the ground.' },
        { q: 'What do rainforests need to grow so lush?', options: ['Cold and snow', 'Warmth and lots of rain', 'Dry air', 'Strong salty winds'], answer: 1,
          explain: 'Plenty of rain and warm temperatures all year let plants grow quickly.' },
        { q: 'Why are rainforests so important?', options: ['They’re home to a huge variety of plants and animals', 'They stop the Sun from shining', 'They create all the world’s snow', 'They are only decoration'], answer: 0,
          explain: 'Rainforests shelter an enormous variety of living things and help regulate climate and water.' },
      ],
    },
    {
      id: 'earthquakes', title: 'Earthquakes & Plate Tectonics', category: 'Earth & Nature', emoji: '🌍', audience: 'teen',
      keywords: ['plates', 'seismic', 'fault', 'magnitude', 'seismograph', 'quake', 'tectonic', 'earth'],
      summary: {
        kid: 'Earthquakes happen when giant pieces of Earth’s crust, called plates, slip and bump against each other. That makes the ground shake.',
        teen: 'Earthquakes release energy when stress built up along a fault suddenly slips. Earth’s outer shell is split into tectonic plates that move a few centimetres each year.',
      },
      facts: {
        kid: [
          'Earth’s outer shell is broken into big pieces called plates.',
          'Plates move very slowly, about as fast as your fingernails grow.',
          'Scientists use a machine called a seismograph to measure shaking.',
        ],
        teen: [
          'Each whole-number step on the magnitude scale means about 32 times more energy is released.',
          'The focus is where a quake starts underground. The epicentre is the point on the surface directly above it.',
          'P-waves travel faster than S-waves, so they arrive at seismographs first.',
        ],
      },
      labels: ['Fault line', 'Epicentre', 'Tectonic plates'],
      caption: 'Two tectonic plates meeting at a fault, where earthquakes begin.',
      quiz: [
        { q: 'What are the giant moving pieces of Earth’s outer shell called?', options: ['Tectonic plates', 'Ocean currents', 'Lava tubes', 'Continents only'], answer: 0,
          explain: 'Tectonic plates slowly move and collide, slide past, or pull away from each other.' },
        { q: 'Which tool measures earthquake shaking?', options: ['Barometer', 'Seismograph', 'Thermometer', 'Telescope'], answer: 1,
          explain: 'A seismograph records the vibrations from earthquakes.' },
        { q: 'What is the point on the surface directly above where an earthquake starts?', options: ['Epicentre', 'Fault', 'Crater', 'Summit'], answer: 0,
          explain: 'The epicentre is directly above the focus, where the rock first slips.' },
        { q: 'Which seismic waves arrive first?', options: ['S-waves', 'Surface waves', 'P-waves', 'Tidal waves'], answer: 2,
          explain: 'P stands for “primary”: these waves travel fastest and are detected first.' },
        { q: 'Each whole-number step up the magnitude scale means about how much more energy?', options: ['2 times', '10 times', '32 times', '100 times'], answer: 2,
          explain: 'The shaking grows about 10 times per step, but the energy released grows about 32 times.' },
      ],
    },

    /* ---------------------------- HUMAN BODY ---------------------------- */
    {
      id: 'the-brain', title: 'The Brain', category: 'Human Body', emoji: '🧠', audience: 'both',
      keywords: ['neurons', 'memory', 'thinking', 'sleep', 'nerves', 'mind', 'cerebellum'],
      summary: {
        kid: 'Your brain is the control center of your body. It helps you think, feel, move, remember and dream.',
        teen: 'The brain is a network of about 86 billion neurons that send electrical and chemical signals. It coordinates thought, movement, memory, emotion and the body’s automatic functions.',
      },
      facts: {
        kid: [
          'Your brain weighs about as much as a small cantaloupe.',
          'Your brain keeps working while you sleep.',
          'Messages zoom between your brain and body along nerves.',
        ],
        teen: [
          'The brain has about 86 billion neurons connected by trillions of synapses.',
          'It is only about 2% of your body weight but uses roughly 20% of your energy.',
          'Sleep helps the brain strengthen memories from the day.',
        ],
      },
      labels: ['Cerebrum', 'Cerebellum', 'Brainstem'],
      caption: 'The three main parts of the human brain.',
      quiz: [
        { q: 'What is the main job of the brain?', options: ['Pumping blood', 'Controlling the body and thinking', 'Digesting food', 'Making bones'], answer: 1,
          explain: 'The brain is the body’s control center for thinking, feeling and movement.' },
        { q: 'What are the cells that send messages in the brain called?', options: ['Neurons', 'Platelets', 'Cartilage', 'Follicles'], answer: 0,
          explain: 'Neurons carry messages as tiny electrical and chemical signals.' },
        { q: 'Which part of the brain helps with balance and coordination?', options: ['Cerebellum', 'Cornea', 'Pancreas', 'Retina'], answer: 0,
          explain: 'The cerebellum helps you stay balanced and move smoothly.' },
        { q: 'Does your brain keep working while you sleep?', options: ['No, it switches off', 'Yes, it stays active', 'Only when you dream', 'Only in the morning'], answer: 1,
          explain: 'Your brain stays busy at night, controlling breathing and organizing memories.' },
        { q: 'About how much of your body’s energy does the brain use?', options: ['About 2%', 'About 20%', 'About 50%', 'About 90%'], answer: 1,
          explain: 'The brain is small, but it uses about a fifth of the body’s energy.' },
      ],
    },
    {
      id: 'the-heart', title: 'The Heart', category: 'Human Body', emoji: '❤️', audience: 'kid',
      keywords: ['blood', 'pulse', 'circulation', 'oxygen', 'muscle', 'heartbeat', 'chambers'],
      summary: {
        kid: 'Your heart is a strong muscle that pumps blood all around your body. The blood carries oxygen and nutrients to every part of you.',
        teen: 'The heart is a four-chambered muscular pump. The right side sends blood to the lungs to pick up oxygen, and the left side pumps oxygen-rich blood to the rest of the body.',
      },
      facts: {
        kid: [
          'Your heart is about the size of your fist.',
          'Your heart beats around 100,000 times every day.',
          'When you run, your heart beats faster to send more oxygen to your muscles.',
        ],
        teen: [
          'The heart has four chambers: two atria on top and two ventricles below.',
          'A resting heart rate for most teens is about 60 to 100 beats per minute.',
          'Valves keep blood moving in one direction, and their closing makes the “lub-dub” sound.',
        ],
      },
      labels: ['Atrium', 'Ventricle', 'Valve'],
      caption: 'The heart and the parts that keep blood flowing.',
      quiz: [
        { q: 'What does the heart pump?', options: ['Air', 'Blood', 'Food', 'Water'], answer: 1,
          explain: 'The heart pumps blood through blood vessels to every part of the body.' },
        { q: 'How many chambers does a human heart have?', options: ['2', '3', '4', '6'], answer: 2,
          explain: 'There are four chambers: two atria and two ventricles.' },
        { q: 'What happens to your heart rate when you run?', options: ['It beats faster', 'It stops', 'It beats slower', 'It stays exactly the same'], answer: 0,
          explain: 'Your heart speeds up to deliver more oxygen to hard-working muscles.' },
        { q: 'What does blood carry around your body?', options: ['Oxygen and nutrients', 'Only sunlight', 'Only air', 'Sound waves'], answer: 0,
          explain: 'Blood delivers oxygen and nutrients and carries waste away.' },
        { q: 'What is the heart mostly made of?', options: ['Bone', 'Muscle', 'Fat only', 'Metal'], answer: 1,
          explain: 'The heart is a special muscle that never gets to rest.' },
      ],
    },
    {
      id: 'dna', title: 'DNA', category: 'Human Body', emoji: '🧬', audience: 'teen',
      keywords: ['genes', 'genetics', 'heredity', 'double helix', 'cells', 'genome', 'chromosomes'],
      summary: {
        kid: 'DNA is like a tiny instruction book inside almost every cell. It tells your body how to grow and helps decide things like your eye color.',
        teen: 'DNA is a double-helix molecule that stores genetic information in a sequence of four bases: A, T, C and G. Genes are segments of DNA that carry the instructions for making proteins.',
      },
      facts: {
        kid: [
          'You got half of your DNA from each of your parents.',
          'DNA is shaped like a twisted ladder.',
          'Almost every cell in your body has a copy of your DNA.',
        ],
        teen: [
          'Bases pair up in a fixed way: A with T, and C with G.',
          'The human genome has about 3 billion base pairs.',
          'Watson and Crick proposed the double-helix model in 1953, using key X-ray data from Rosalind Franklin.',
        ],
      },
      labels: ['Double helix', 'Base pairs', 'Sugar-phosphate backbone'],
      caption: 'A twisted ladder: the double helix structure of DNA.',
      quiz: [
        { q: 'What shape is DNA?', options: ['A straight line', 'A double helix', 'A circle only', 'A cube'], answer: 1,
          explain: 'DNA twists into a double helix, like a spiral staircase or twisted ladder.' },
        { q: 'Where do you get your DNA from?', options: ['Half from each parent', 'Only your mother', 'Only your father', 'From your friends'], answer: 0,
          explain: 'You inherit half of your DNA from each biological parent.' },
        { q: 'In DNA, which base pairs with A (adenine)?', options: ['C', 'G', 'T', 'A'], answer: 2,
          explain: 'A always pairs with T, and C always pairs with G.' },
        { q: 'What do we call segments of DNA that carry instructions for making proteins?', options: ['Genes', 'Muscles', 'Organs', 'Platelets'], answer: 0,
          explain: 'Genes are the instructions that cells read to build proteins.' },
        { q: 'About how many base pairs are in the human genome?', options: ['3 thousand', '3 million', '3 billion', '3 trillion'], answer: 2,
          explain: 'The human genome contains roughly 3 billion base pairs.' },
      ],
    },
  ];
  const TOPIC_BY_ID = new Map(TOPICS.map((t) => [t.id, t]));


  /* ========================================================================
     2. STATE & STORAGE
     ====================================================================== */

  const STORAGE_KEY = 'wildWonders.topics.v1';

  const toCount = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  };

  const defaultState = () => ({ level: 'kid', topics: {} });

  /** Rebuild trustworthy state from whatever is in storage (never trust it). */
  function sanitize(raw) {
    const s = defaultState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
    if (raw.level === 'kid' || raw.level === 'teen') s.level = raw.level;
    const saved = raw.topics && typeof raw.topics === 'object' ? raw.topics : {};
    TOPICS.forEach((t) => {
      const r = saved[t.id];
      if (!r || typeof r !== 'object') return;
      const attempts = toCount(r.attempts);
      if (attempts === 0) return;
      s.topics[t.id] = {
        attempts,
        best: Math.min(toCount(r.best), QUIZ_LENGTH),
        badge: typeof r.badge === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.badge) ? r.badge : '',
      };
    });
    return s;
  }

  let storageWorks = true;
  function readStorage() {
    try {
      const text = window.localStorage.getItem(STORAGE_KEY);
      return text ? JSON.parse(text) : null;
    } catch (err) {
      storageWorks = false;        // blocked storage or invalid JSON
      return null;
    }
  }
  function writeStorage() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      storageWorks = false;
    }
  }

  let state = sanitize(readStorage());

  const completedCount = () => Object.keys(state.topics).length;
  const badgeCount = () => Object.values(state.topics).filter((r) => r.badge).length;

  const todayKey = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };

  /** Save one finished quiz. Returns { passed, newBadge }. */
  function recordQuiz(topicId, score) {
    const rec = state.topics[topicId] || { attempts: 0, best: 0, badge: '' };
    rec.attempts += 1;
    rec.best = Math.max(rec.best, score);
    const passed = score / QUIZ_LENGTH >= PASS_RATIO;
    const newBadge = passed && !rec.badge;     // a badge is awarded only once
    if (newBadge) rec.badge = todayKey();
    state.topics[topicId] = rec;
    writeStorage();
    updateNavCount();
    return { passed, newBadge };
  }


  /* ========================================================================
     3. HELPERS
     ====================================================================== */

  const $ = (id) => document.getElementById(id);

  /** Tiny DOM builder. Text always goes through textContent / text nodes (safe). */
  function h(tag, props = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [key, val] of Object.entries(props)) {
      if (val === null || val === undefined || val === false) continue;
      if (key === 'class') el.className = val;
      else if (key === 'text') el.textContent = val;
      else if (key === 'on') Object.entries(val).forEach(([ev, fn]) => el.addEventListener(ev, fn));
      else if (key === 'dataset') Object.assign(el.dataset, val);
      else el.setAttribute(key, val === true ? '' : val);
    }
    kids.flat().forEach((k) => {
      if (k === null || k === undefined || k === false) return;
      el.append(k.nodeType ? k : document.createTextNode(String(k)));
    });
    return el;
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  let toastTimer = null;
  function toast(message) {
    const el = $('toast');
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3400);
  }

  function updateNavCount() {
    $('nav-count').textContent = String(badgeCount());
  }

  const audienceText = (a) => (a === 'kid' ? 'Kid-Friendly' : a === 'teen' ? 'Teen' : 'All ages');


  /* ========================================================================
     4. NARRATOR — "Read Aloud" using the browser's built-in speech
     ====================================================================== */

  const narrator = {
    supported: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
    token: 0,          // bumps on every start/stop so stale callbacks are ignored
    state: 'idle',     // 'idle' | 'playing' | 'paused'
    onChange: null,

    /** Speak long text as a queue of sentences (avoids browsers cutting off long speech). */
    start(text, onChange) {
      if (!this.supported) return false;
      this.stop();
      this.onChange = onChange;
      const myToken = ++this.token;
      const sentences = (text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [text]).map((s) => s.trim()).filter(Boolean);
      this.set('playing');

      const next = () => {
        if (myToken !== this.token) return;
        const sentence = sentences.shift();
        if (!sentence) { this.set('idle'); return; }
        const u = new SpeechSynthesisUtterance(sentence);
        u.lang = 'en-US';
        u.rate = 0.95;
        u.onend = next;
        u.onerror = (e) => {
          if (myToken !== this.token) return;
          if (e.error === 'canceled' || e.error === 'interrupted') return;
          this.set('error');           // e.g. this device has no speech voices
        };
        window.speechSynthesis.speak(u);
      };
      next();
      return true;
    },
    pause()  { if (this.state === 'playing') { window.speechSynthesis.pause();  this.set('paused'); } },
    resume() { if (this.state === 'paused')  { window.speechSynthesis.resume(); this.set('playing'); } },
    stop() {
      this.token += 1;
      if (this.supported) window.speechSynthesis.cancel();
      this.set('idle');
    },
    set(next) {
      this.state = next === 'error' ? 'idle' : next;
      if (this.onChange) this.onChange(next);
    },
  };


  /* ========================================================================
     5. ILLUSTRATION — labeled picture drawn as an SVG
     ====================================================================== */

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CATEGORY_COLORS = {
    'Space': ['#2a1b6e', '#6b3fd1'],
    'Earth & Nature': ['#1f7a4d', '#6cc56b'],
    'Animals': ['#c2570c', '#f5a524'],
    'Human Body': ['#c23358', '#ff9a8b'],
  };

  function svgEl(tag, attrs = {}, text) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (text !== undefined) el.textContent = text;
    return el;
  }

  /** A big emoji on a gradient, with three labeled call-outs pointing at it. */
  function buildIllustration(topic) {
    const [c1, c2] = CATEGORY_COLORS[topic.category];
    const gid = `grad-${topic.id}`;
    const svg = svgEl('svg', { viewBox: '0 0 600 300', role: 'img', 'aria-labelledby': `t-${topic.id} d-${topic.id}` });
    svg.append(
      svgEl('title', { id: `t-${topic.id}` }, `Illustration: ${topic.title}`),
      svgEl('desc', { id: `d-${topic.id}` }, `${topic.caption} Labels: ${topic.labels.join(', ')}.`),
    );

    const defs = svgEl('defs');
    const grad = svgEl('linearGradient', { id: gid, x1: '0', y1: '0', x2: '1', y2: '1' });
    grad.append(svgEl('stop', { offset: '0', 'stop-color': c1 }), svgEl('stop', { offset: '1', 'stop-color': c2 }));
    defs.appendChild(grad);
    svg.append(defs, svgEl('rect', { width: 600, height: 300, fill: `url(#${gid})` }));

    // Soft decorative circles
    [[70, 250, 60], [540, 40, 80], [520, 270, 45]].forEach(([cx, cy, r]) =>
      svg.appendChild(svgEl('circle', { cx, cy, r, fill: 'rgba(255,255,255,.12)' })));

    // Centre picture
    svg.appendChild(svgEl('text', {
      x: 300, y: 190, 'font-size': 130, 'text-anchor': 'middle',
      'font-family': '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif',
    }, topic.emoji));

    // Labeled call-outs: [label x, label y, anchor, point x, point y]
    const spots = [
      [24, 48, 'start', 240, 130],
      [576, 48, 'end', 365, 125],
      [576, 262, 'end', 360, 205],
    ];
    topic.labels.forEach((label, i) => {
      const [x, y, anchor, px, py] = spots[i];
      const w = label.length * 8.6 + 26;
      const rectX = anchor === 'start' ? x - 12 : x - w + 12;
      const lineFromX = anchor === 'start' ? x - 12 + w : x - w + 12;
      svg.append(
        svgEl('line', { x1: lineFromX, y1: y - 6, x2: px, y2: py, stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' }),
        svgEl('circle', { cx: px, cy: py, r: 7, fill: '#ffc857', stroke: '#1f3a2b', 'stroke-width': 3 }),
        svgEl('rect', { x: rectX, y: y - 26, width: w, height: 34, rx: 17, fill: '#fff', stroke: '#1f3a2b', 'stroke-width': 3 }),
        svgEl('text', {
          x: rectX + w / 2, y: y - 4, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800,
          'font-family': 'ui-rounded, "Trebuchet MS", system-ui, sans-serif', fill: '#1f3a2b',
        }, label),
      );
    });
    return svg;
  }


  /* ========================================================================
     6. VIEWS
     ====================================================================== */

  const view = () => $('view');

  /* ---------------------------------------------------------------------
     FEATURE 1 — Science Topic Catalog & Search
     --------------------------------------------------------------------- */

  // Filters persist while you move around the site.
  const filters = { category: 'all', level: 'all', query: '' };

  function viewCatalog() {
    const page = h('div', { class: 'page' });

    page.append(
      h('section', { class: 'hero' },
        h('h1', { text: 'Explore the wonders of science! 🔬', tabindex: '-1' }),
        h('p', { text: 'Pick a topic, read a bite-sized lesson, take a quick quiz and collect badges. Go at your own pace, because there are no timers here.' }),
        h('div', { class: 'hero__floaters', 'aria-hidden': 'true' },
          h('span', { text: '🌋' }), h('span', { text: '🐙' }), h('span', { text: '🧠' }), h('span', { text: '🚀' })),
      ),
    );

    /* ----- Controls ----- */
    const searchInput = h('input', {
      id: 'search', type: 'search', autocomplete: 'off',
      placeholder: 'Try “volcano”, “heart” or “gravity”…',
    });
    searchInput.value = filters.query;

    const catRow = h('div', { class: 'chip-row', role: 'group', 'aria-label': 'Filter by category' },
      h('span', { class: 'chip-row__label', text: 'Category:' }));
    const levelRow = h('div', { class: 'chip-row', role: 'group', 'aria-label': 'Filter by reading level' },
      h('span', { class: 'chip-row__label', text: 'Level:' }));

    const catButtons = [['all', 'All'], ...CATEGORIES.map((c) => [c, c])].map(([value, label]) => {
      const b = h('button', { type: 'button', class: 'chip', text: label, dataset: { value } });
      b.addEventListener('click', () => { filters.category = value; update(); });
      catRow.appendChild(b);
      return b;
    });
    const levelButtons = [['all', 'All levels'], ['kid', 'Kid-Friendly'], ['teen', 'Teen']].map(([value, label]) => {
      const b = h('button', { type: 'button', class: 'chip', text: label, dataset: { value } });
      b.addEventListener('click', () => { filters.level = value; update(); });
      levelRow.appendChild(b);
      return b;
    });

    page.append(h('section', { class: 'controls', 'aria-label': 'Find a topic' },
      h('div', { class: 'search' }, h('label', { for: 'search', text: '🔎 Search topics' }), searchInput),
      catRow, levelRow));

    /* ----- Results ----- */
    const count = h('p', { class: 'results-count', 'aria-live': 'polite' });
    const grid = h('div', { class: 'grid' });
    const empty = h('section', { class: 'card empty', hidden: true });
    page.append(count, grid, empty);

    function matches() {
      const q = filters.query.trim().toLowerCase();
      return TOPICS.filter((t) => {
        if (filters.category !== 'all' && t.category !== filters.category) return false;
        if (filters.level !== 'all' && t.audience !== filters.level && t.audience !== 'both') return false;
        if (!q) return true;
        return `${t.title} ${t.category} ${t.keywords.join(' ')}`.toLowerCase().includes(q);   // case-insensitive
      });
    }

    function card(t) {
      const earned = state.topics[t.id] && state.topics[t.id].badge;
      return h('a', { class: 'topic-card', href: `#/topic/${t.id}`, dataset: { cat: t.category } },
        h('div', { class: 'tile', 'aria-hidden': 'true' }, h('span', { text: t.emoji })),
        earned ? h('span', { class: 'topic-card__badge', title: 'Badge earned', text: '🏅' }) : null,
        h('div', { class: 'topic-card__body' },
          h('h2', { class: 'topic-card__title', text: t.title }),
          h('div', { class: 'topic-card__meta' },
            h('span', { class: 'pill', text: t.category }),
            h('span', { class: 'pill pill--soft', text: audienceText(t.audience) })),
          h('span', { class: 'topic-card__go', text: 'Explore →' })));
    }

    function update() {
      catButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === filters.category)));
      levelButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === filters.level)));

      const list = matches();
      grid.replaceChildren(...list.map(card));
      count.textContent = list.length === 1 ? '1 topic found' : `${list.length} topics found`;

      // Edge case: no results -> friendly message + other categories to try.
      empty.hidden = list.length > 0;
      if (list.length === 0) {
        const q = filters.query.trim();
        empty.replaceChildren(
          h('div', { class: 'empty__emoji', 'aria-hidden': 'true', text: '🔎' }),
          h('h2', { text: q ? `We couldn’t find “${q}” yet!` : 'No topics match those filters yet!' }),
          h('p', { class: 'muted', text: 'New wonders are added all the time. Why not explore one of these categories instead?' }),
          h('div', { class: 'chip-row' }, CATEGORIES.map((c) =>
            h('button', {
              type: 'button', class: 'btn btn--ghost', text: c,
              on: { click: () => { filters.category = c; filters.level = 'all'; filters.query = ''; searchInput.value = ''; update(); } },
            }))),
          h('button', {
            type: 'button', class: 'link-btn', text: 'Clear search and filters',
            on: { click: () => { filters.category = 'all'; filters.level = 'all'; filters.query = ''; searchInput.value = ''; update(); } },
          }));
      }
    }

    searchInput.addEventListener('input', () => { filters.query = searchInput.value; update(); });
    update();
    return { node: page, focus: page.querySelector('h1') };
  }

  /* ---------------------------------------------------------------------
     FEATURE 2 — Interactive Topic Exploration (+ Feature 3 quiz at the end)
     --------------------------------------------------------------------- */

  function viewTopic(topic) {
    const page = h('div', { class: 'page', dataset: { cat: topic.category } });
    page.dataset.cat = topic.category;

    page.append(h('p', { class: 'crumbs' }, h('a', { href: '#/', text: '← Back to all topics' })));

    /* ----- Header + toolbar ----- */
    const title = h('h1', { text: topic.title, tabindex: '-1' });
    const levelBtns = Object.entries(LEVELS).map(([key, info]) =>
      h('button', {
        type: 'button', class: 'chip', dataset: { level: key },
        text: `${info.label} (ages ${info.ages})`,
        on: { click: () => setLevel(key) },
      }));
    const readBtn = h('button', { type: 'button', class: 'btn btn--green', text: '🔊 Read Aloud' });
    const pauseBtn = h('button', { type: 'button', class: 'btn btn--ghost', text: '⏸ Pause', hidden: true });
    const stopBtn = h('button', { type: 'button', class: 'btn btn--ghost', text: '⏹ Stop', hidden: true });
    const note = h('p', { class: 'narration-note', role: 'status', hidden: true });

    page.append(h('header', { class: 'card topic-head' },
      h('div', { class: 'topic-head__title' },
        h('span', { class: 'topic-head__emoji', 'aria-hidden': 'true', text: topic.emoji }),
        h('div', {}, title, h('span', { class: 'pill', text: topic.category }))),
      h('div', { class: 'toolbar' },
        h('div', { class: 'toolbar__group', role: 'group', 'aria-label': 'Reading level' },
          h('span', { class: 'toolbar__label', text: 'Reading level:' }), levelBtns),
        h('div', { class: 'toolbar__group' }, readBtn, pauseBtn, stopBtn)),
      note));

    /* ----- Summary, facts, labeled image ----- */
    const summary = h('p', { class: 'summary' });
    const factList = h('ul');
    const layout = h('div', { class: 'topic-layout' },
      h('section', { class: 'card', 'aria-label': 'Lesson' },
        summary,
        h('div', { class: 'facts' }, h('h2', { text: '💡 Did You Know?' }), factList)),
      h('figure', { class: 'card figure' },
        buildIllustration(topic),
        h('figcaption', { text: `Figure: ${topic.caption}` })));
    page.append(layout);

    function renderContent() {
      const lvl = state.level;
      summary.textContent = topic.summary[lvl];
      factList.replaceChildren(...topic.facts[lvl].map((f) =>
        h('li', { class: 'fact' }, h('span', { class: 'fact__icon', 'aria-hidden': 'true', text: '✨' }), h('span', { text: f }))));
      levelBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.level === lvl)));
    }

    function setLevel(key) {
      if (state.level === key) return;
      narrator.stop();                        // narration never continues on the old level
      state.level = key;
      writeStorage();                         // remembered for the next topic you open
      renderContent();
    }

    /* ----- Read Aloud ----- */
    function syncNarration(s) {
      const idle = s === 'idle' || s === 'error';
      readBtn.textContent = idle ? '🔊 Read Aloud' : '🔊 Reading…';
      readBtn.disabled = !idle;
      pauseBtn.hidden = idle;
      stopBtn.hidden = idle;
      pauseBtn.textContent = s === 'paused' ? '▶ Resume' : '⏸ Pause';
      if (s === 'error') {
        note.hidden = false;
        note.textContent = 'Sorry, audio couldn’t start on this device. You can still read the lesson below.';
      } else if (narrator.supported) {
        note.hidden = true;
      }
    }
    if (!narrator.supported) {
      readBtn.disabled = true;
      note.hidden = false;
      note.textContent = 'Read Aloud isn’t available in this browser, but you can read the lesson below.';
    }
    readBtn.addEventListener('click', () => {
      const lvl = state.level;
      const text = `${topic.title}. ${topic.summary[lvl]} Did you know? ${topic.facts[lvl].join(' ')}`;
      narrator.start(text, syncNarration);
    });
    pauseBtn.addEventListener('click', () => (narrator.state === 'paused' ? narrator.resume() : narrator.pause()));
    stopBtn.addEventListener('click', () => narrator.stop());

    renderContent();

    /* ----- Quiz at the end of the lesson ----- */
    page.append(buildQuiz(topic));

    return { node: page, focus: title };
  }

  /* ---------------------------------------------------------------------
     FEATURE 3 — Knowledge Quiz & Badges
     --------------------------------------------------------------------- */

  function buildQuiz(topic) {
    const box = h('section', { class: 'card quiz', 'aria-labelledby': 'quiz-title' });

    function start() {
      // Shuffle questions and answer order for each attempt so retakes stay fresh.
      const questions = shuffle(topic.quiz).slice(0, QUIZ_LENGTH).map((q) => ({
        q: q.q, explain: q.explain,
        opts: shuffle(q.options.map((text, i) => ({ text, ok: i === q.answer }))),
      }));
      let index = 0;
      let score = 0;

      function showQuestion() {
        const q = questions[index];
        let locked = false;

        const feedback = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
        const nextBtn = h('button', {
          type: 'button', class: 'btn', disabled: true,
          text: index === questions.length - 1 ? 'See my results 🏁' : 'Next question →',
          on: { click: () => { index += 1; index < questions.length ? showQuestion() : showResults(); } },
        });
        const optButtons = q.opts.map((opt, i) => {
          const b = h('button', { type: 'button', class: 'option' },
            h('span', { class: 'option__key', 'aria-hidden': 'true', text: String.fromCharCode(65 + i) }),
            h('span', { text: opt.text }));
          b.addEventListener('click', () => {
            if (locked) return;                                   // one answer per question
            locked = true;
            optButtons.forEach((x) => { x.disabled = true; });    // lock instantly: no double-taps
            const right = opt.ok;
            if (right) score += 1;
            optButtons.forEach((x, j) => {
              if (q.opts[j].ok) x.classList.add('is-correct');
              else if (x === b) x.classList.add('is-wrong');
              else x.classList.add('is-dim');
            });
            // Immediate feedback: correct / incorrect + a short explanation.
            const correctText = q.opts.find((o) => o.ok).text;
            feedback.className = `feedback ${right ? 'is-good' : 'is-bad'}`;
            feedback.replaceChildren(
              h('strong', { text: right ? '✅ Correct!' : `❌ Not quite. The answer is “${correctText}”.` }),
              h('span', { text: q.explain }));
            nextBtn.disabled = false;
            nextBtn.focus();
          });
          return b;
        });

        const bar = h('i');
        bar.style.width = `${(index / questions.length) * 100}%`;
        box.replaceChildren(
          h('div', { class: 'quiz__top' },
            h('h2', { id: 'quiz-title', text: '🧩 Quick Quiz' }),
            h('span', { class: 'quiz__step', text: `Question ${index + 1} of ${questions.length}` })),
          h('div', { class: 'meter', 'aria-hidden': 'true' }, bar),
          h('h3', { class: 'quiz__q', text: q.q }),
          h('div', { class: 'options' }, optButtons),
          feedback,
          h('div', { class: 'quiz__footer' }, nextBtn));
      }

      function showResults() {
        const total = questions.length;
        const { passed, newBadge } = recordQuiz(topic.id, score);
        const hasBadge = Boolean(state.topics[topic.id].badge);
        const percent = Math.round((score / total) * 100);

        const parts = [
          h('h2', { id: 'quiz-title', text: '🎉 Quiz complete!' }),
          h('p', { class: 'result__score', text: `You scored ${score} out of ${total}` }),
          h('p', { class: 'muted', text: `${percent}% correct · you need ${Math.ceil(PASS_RATIO * total)} out of ${total} (80%) to earn the badge` }),
        ];

        if (passed && newBadge) {
          parts.push(h('div', { class: 'badge-card', dataset: { cat: topic.category } },
            h('div', { class: 'badge-card__medal', 'aria-hidden': 'true', text: topic.emoji }),
            h('strong', { text: `🏅 New badge: ${topic.title} Explorer!` }),
            h('span', { text: 'It’s now on your Progress page.' })));
          toast(`🏅 Badge earned: ${topic.title} Explorer!`);
        } else if (passed) {
          parts.push(h('p', { text: '🌟 Great job! You already have this topic’s badge, and it stays safely in your collection.' }));
        } else {
          parts.push(h('p', { text: hasBadge
            ? '💪 Good try! Your badge is still yours. Retake the quiz any time to practice.'
            : '💪 Good effort! Read the lesson again and give it another go. You can retake the quiz as many times as you like.' }));
        }

        parts.push(h('div', { class: 'result__actions' },
          h('button', { type: 'button', class: 'btn btn--green', text: '🔁 Retake quiz', on: { click: start } }),
          h('a', { class: 'btn btn--ghost', href: '#/dashboard', text: '🏅 My Progress' }),
          h('a', { class: 'btn btn--ghost', href: '#/', text: '🔭 More topics' })));

        box.replaceChildren(h('div', { class: 'result' }, parts));
      }

      showQuestion();
    }

    start();
    return box;
  }

  /* ---------------------------------------------------------------------
     FEATURE 4 — Progress Dashboard
     --------------------------------------------------------------------- */

  function viewDashboard() {
    const page = h('div', { class: 'page' });
    const done = completedCount();
    const badges = badgeCount();
    const attempts = Object.values(state.topics).reduce((sum, r) => sum + r.attempts, 0);
    const title = h('h1', { text: '🏅 My Progress', tabindex: '-1' });

    const bar = h('i');
    bar.style.width = `${Math.round((done / TOPICS.length) * 100)}%`;

    page.append(
      title,
      h('p', { class: 'muted', text: 'Everything here is saved on this device only. Parents and teachers can look at this page to see what a learner has explored.' }),
      h('section', { class: 'stats', 'aria-label': 'Summary' },
        statCard(`${done} of ${TOPICS.length}`, 'Topics completed'),
        statCard(String(badges), 'Badges earned'),
        statCard(String(attempts), 'Quizzes taken')),
      h('section', { class: 'card progress-row' },
        h('p', { text: `Topics completed: ${done} of ${TOPICS.length}` }),
        h('div', { class: 'meter', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(TOPICS.length), 'aria-valuenow': String(done), 'aria-label': 'Topics completed' }, bar)));

    // Empty state
    if (done === 0) {
      page.append(h('section', { class: 'card empty' },
        h('div', { class: 'empty__emoji', 'aria-hidden': 'true', text: '🌱' }),
        h('h2', { text: 'No badges yet. Pick a topic to start!' }),
        h('p', { class: 'muted', text: 'Read a lesson, take the 5-question quiz and score 4 or more to earn your first badge.' }),
        h('a', { class: 'btn', href: '#/', text: '🔭 Explore topics' })));
    }

    // Badge collection (earned ones are in colour; the rest are waiting)
    page.append(h('h2', { text: 'Badge collection' }));
    page.append(h('div', { class: 'badge-grid' }, TOPICS.map((t) => {
      const r = state.topics[t.id];
      const earned = Boolean(r && r.badge);
      let status = 'Not started yet';
      if (r) status = earned ? `Earned ${r.badge} · Best ${r.best}/${QUIZ_LENGTH}` : `Best ${r.best}/${QUIZ_LENGTH} · need 4 for the badge`;
      return h('a', { class: `badge-tile${earned ? ' is-earned' : ''}`, href: `#/topic/${t.id}`, dataset: { cat: t.category } },
        h('span', { class: 'badge-tile__medal', 'aria-hidden': 'true', text: t.emoji }),
        h('span', { class: 'badge-tile__title', text: `${t.title} Explorer` }),
        h('span', { class: 'badge-tile__status', text: earned ? `🏅 ${status}` : status }));
    })));

    if (done > 0) {
      page.append(h('p', {}, h('button', {
        type: 'button', class: 'link-btn', text: 'Reset my progress',
        on: { click: () => {
          if (window.confirm('Reset all badges and quiz scores on this device? This cannot be undone.')) {
            state = defaultState();
            writeStorage();
            updateNavCount();
            route();
            toast('Progress reset. A fresh start!');
          }
        } },
      })));
    }
    return { node: page, focus: title };
  }

  function statCard(value, label) {
    return h('div', { class: 'card stat' }, h('span', { class: 'stat__value', text: value }), h('span', { class: 'stat__label', text: label }));
  }

  /* ---------------------------------------------------------------------
     FEATURE 5 — Safe Learning Space
     --------------------------------------------------------------------- */

  function viewSafety() {
    const page = h('div', { class: 'page' });
    const title = h('h1', { text: '🛡️ A safe place to explore', tabindex: '-1' });
    const items = [
      ['🚫', 'No ads', 'Wild Wonders never shows ads, pop-ups or sponsored content.'],
      ['🙈', 'No accounts', 'There is nothing to sign up for. No email, no password, no username.'],
      ['🔒', 'No personal information', 'We never ask for names, ages, photos or locations. Nothing is sent over the internet.'],
      ['📱', 'Progress stays on your device', 'Badges and scores are saved only in this browser. You can reset them any time from the Progress page.'],
      ['📚', 'Written for the right age', 'Every topic has a Kid-Friendly (ages 7–11) and a Teen (ages 12–16) version of the lesson.'],
      ['👨‍👩‍👧', 'Easy for grown-ups to review', 'Parents and teachers can open My Progress to see which topics were explored and which badges were earned.'],
    ];
    page.append(title,
      h('section', { class: 'card' },
        h('p', { text: 'Learning should feel safe and calm. Here is how Wild Wonders protects young explorers:' }),
        h('ul', { class: 'safety-list' }, items.map(([icon, head, body]) =>
          h('li', {}, h('span', { class: 'safety-list__icon', 'aria-hidden': 'true', text: icon }),
            h('div', {}, h('strong', { text: head }), h('span', { text: body })))))),
      h('p', {}, h('a', { class: 'btn', href: '#/', text: '🔭 Start exploring' })));
    return { node: page, focus: title };
  }

  function viewNotFound() {
    const page = h('div', { class: 'page' });
    const title = h('h1', { text: 'Oops! We couldn’t find that page 🧭', tabindex: '-1' });
    page.append(title,
      h('section', { class: 'card empty' },
        h('div', { class: 'empty__emoji', 'aria-hidden': 'true', text: '🗺️' }),
        h('p', { text: 'That topic may have wandered off. Let’s head back to the catalog.' }),
        h('a', { class: 'btn', href: '#/', text: '🔭 Explore topics' })));
    return { node: page, focus: title };
  }


  /* ========================================================================
     7. ROUTER & BOOT
     ====================================================================== */

  function route() {
    narrator.stop();                                   // narration never outlives its page

    const parts = (window.location.hash || '#/').replace(/^#\/?/, '').split('/').filter(Boolean);
    let name = 'catalog';
    let screen;

    if (parts[0] === 'topic') {
      const topic = TOPIC_BY_ID.get(decodeURIComponent(parts[1] || ''));
      if (topic) { name = 'topic'; screen = viewTopic(topic); }
      else { name = 'notfound'; screen = viewNotFound(); }
    } else if (parts[0] === 'dashboard') { name = 'dashboard'; screen = viewDashboard(); }
    else if (parts[0] === 'safety') { name = 'safety'; screen = viewSafety(); }
    else if (parts.length === 0) { screen = viewCatalog(); }
    else { name = 'notfound'; screen = viewNotFound(); }

    view().replaceChildren(screen.node);

    // Highlight the current section in the navigation.
    document.querySelectorAll('.nav a').forEach((a) => {
      const current = a.dataset.route === name || (name === 'topic' && a.dataset.route === 'catalog');
      if (current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });

    window.scrollTo(0, 0);
    if (screen.focus) screen.focus.focus({ preventScroll: true });
    document.title = name === 'topic' ? `${screen.focus.textContent} — Wild Wonders` : 'Wild Wonders — Explore Science & the World';
  }

  function boot() {
    updateNavCount();
    window.addEventListener('hashchange', route);
    window.addEventListener('pagehide', () => narrator.stop());
    route();
    if (!storageWorks) {
      toast('Heads up: this browser won’t save your progress, so it resets when you close the tab.');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();