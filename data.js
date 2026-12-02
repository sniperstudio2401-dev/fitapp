'use strict';
/* Static data: focus areas, equipment, limits, yoga poses and flows */

const FOCUS = [
  { id: 'chest', label: 'Chest', m: ['chest'] },
  { id: 'back', label: 'Back', m: ['lats', 'middle back', 'traps'] },
  { id: 'shoulders', label: 'Shoulders', m: ['shoulders'] },
  { id: 'arms', label: 'Arms', m: ['biceps', 'triceps', 'forearms'] },
  { id: 'core', label: 'Core', m: ['abdominals', 'lower back'] },
  { id: 'legs', label: 'Legs', m: ['quadriceps', 'hamstrings', 'calves', 'adductors', 'abductors'] },
  { id: 'glutes', label: 'Glutes', m: ['glutes', 'hamstrings'] },
  { id: 'posture', label: 'Posture', m: ['middle back', 'traps', 'lower back', 'shoulders'] },
  { id: 'mobility', label: 'Mobility and flexibility', m: [] },
  { id: 'cardio', label: 'Cardio and fat loss', m: [] },
];

const GOALS = [
  ['general', 'General fitness'],
  ['muscle', 'Build muscle'],
  ['strength', 'Get stronger'],
  ['fatloss', 'Lose fat'],
  ['mobility', 'Mobility and calm'],
];

/* ds = values of the dataset's "equipment" field this item unlocks */
const EQUIP = [
  { id: 'dumbbell', label: 'Dumbbells', ds: ['dumbbell'] },
  { id: 'curl', label: 'Curl rod (EZ bar)', ds: ['e-z curl bar'] },
  { id: 'barbell', label: 'Barbell and plates', ds: ['barbell'] },
  { id: 'kettlebell', label: 'Kettlebell', ds: ['kettlebells'] },
  { id: 'bands', label: 'Resistance bands', ds: ['bands'] },
  { id: 'bench', label: 'Bench', ds: [] },
  { id: 'pullup', label: 'Pull-up bar', ds: [] },
  { id: 'ball', label: 'Exercise ball', ds: ['exercise ball'] },
  { id: 'medball', label: 'Medicine ball', ds: ['medicine ball'] },
  { id: 'foam', label: 'Foam roller', ds: ['foam roll'] },
  { id: 'cable', label: 'Cable machine', ds: ['cable'] },
  { id: 'machines', label: 'Gym machines', ds: ['machine'] },
  { id: 'mat', label: 'Yoga mat', ds: [] },
];

/* Things to avoid per limitation (matched against exercise names) */
const LIMITS = [
  { id: 'knees', label: 'Knees', re: /jump|squat|lunge|plyo|box|step-?up|pistol|sissy|leg extension|burpee|skater|hop|bound|sprint|split/i },
  { id: 'back', label: 'Lower back', re: /deadlift|good morning|bent.?over|hyperextension|back extension|clean|snatch|swing|jackknife|sit-?up|russian twist|rack pull|t-bar/i },
  { id: 'shoulders', label: 'Shoulders', re: /overhead|military|behind|upright row|snatch|handstand|\bdip|arnold|jerk|push press|pull-?up|chin-?up|fly|flye/i },
  { id: 'wrists', label: 'Wrists', re: /push-?up|plank|handstand|burpee|front squat|wrist|clean|\bdip|crawl/i },
  { id: 'neck', label: 'Neck', re: /shrug|neck|behind|bridge|headstand|upright row/i },
];

/* Gym day templates: the muscle each exercise slot trains, in order of priority */
const TPL = {
  FBA: { name: 'Full body A', slots: ['quadriceps', 'chest', 'lats', 'shoulders', 'abdominals', 'biceps', 'triceps'] },
  FBB: { name: 'Full body B', slots: ['hamstrings', 'shoulders', 'middle back', 'chest', 'glutes', 'abdominals', 'triceps'] },
  FBC: { name: 'Full body C', slots: ['quadriceps', 'lats', 'chest', 'glutes', 'biceps', 'abdominals', 'calves'] },
  UP: { name: 'Upper body', slots: ['chest', 'lats', 'shoulders', 'middle back', 'biceps', 'triceps', 'abdominals'] },
  LOW: { name: 'Lower body and core', slots: ['quadriceps', 'hamstrings', 'glutes', 'calves', 'abdominals', 'lower back', 'adductors'] },
  PUSH: { name: 'Push: chest, shoulders, triceps', slots: ['chest', 'shoulders', 'chest', 'triceps', 'shoulders', 'triceps', 'abdominals'] },
  PULL: { name: 'Pull: back and biceps', slots: ['lats', 'middle back', 'lats', 'biceps', 'traps', 'biceps', 'abdominals'] },
  LEGS: { name: 'Legs and glutes', slots: ['quadriceps', 'hamstrings', 'glutes', 'quadriceps', 'calves', 'abdominals', 'adductors'] },
};
const SPLITS = {
  2: ['FBA', 'FBB'],
  3: ['FBA', 'FBB', 'FBC'],
  4: ['UP', 'LOW', 'UP', 'LOW'],
  5: ['PUSH', 'PULL', 'LEGS', 'UP', 'LOW'],
  6: ['PUSH', 'PULL', 'LEGS', 'PUSH', 'PULL', 'LEGS'],
};
/* Which weekdays (Mon=0) gym sessions use, by sessions per week */
const GYM_DAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
const YOGA_DAY_ORDER = [6, 2, 5, 3, 1, 4, 0];

/* Yoga poses. t = default hold in seconds, side = done on both sides, av = limits to avoid, lv = 1 easy .. 3 hard */
const YOGA = [
  { id: 'mountain', n: 'Mountain pose', s: 'Tadasana', lv: 1, f: ['posture', 'balance'], t: 30, steps: ['Stand with feet hip-width apart and weight even on both feet.', 'Lengthen your spine and let the shoulders drop away from your ears.', 'Arms rest by your sides. Breathe slowly through the nose.'] },
  { id: 'forwardfold', n: 'Standing forward fold', s: 'Uttanasana', lv: 1, f: ['hamstrings', 'back'], t: 30, steps: ['Hinge forward from the hips with a long spine.', 'Soften the knees as much as you need. Let your head and arms hang heavy.', 'Hold opposite elbows and sway gently.'] },
  { id: 'downdog', n: 'Downward-facing dog', s: 'Adho Mukha Svanasana', lv: 1, f: ['hamstrings', 'shoulders', 'back'], t: 40, av: ['wrists'], steps: ['From hands and knees, tuck your toes and lift the hips up and back.', 'Press the floor away, spread the fingers, keep the head between the arms.', 'Bend the knees if the back rounds. Pedal the heels if you like.'] },
  { id: 'catcow', n: 'Cat and cow', s: 'Marjaryasana-Bitilasana', lv: 1, f: ['back', 'core', 'posture'], t: 45, steps: ['On hands and knees, wrists under shoulders, knees under hips.', 'Inhale: drop the belly, lift the chest and tailbone.', 'Exhale: round the spine, tuck the chin. Move with your breath.'] },
  { id: 'child', n: "Child's pose", s: 'Balasana', lv: 1, f: ['back', 'hips', 'relax'], t: 40, steps: ['Kneel, big toes together, knees wide. Sit back toward your heels.', 'Fold forward and rest the forehead on the floor, arms long or by your sides.', 'Breathe into the back of your ribs. Place a pillow under the knees if tender.'] },
  { id: 'sphinx', n: 'Sphinx pose', s: 'Salamba Bhujangasana', lv: 1, f: ['back', 'posture'], t: 40, steps: ['Lie on your belly with elbows under the shoulders, forearms flat.', 'Lift the chest gently, keep the legs relaxed and the neck long.', 'Press the pubic bone down and breathe evenly.'] },
  { id: 'cobra', n: 'Cobra', s: 'Bhujangasana', lv: 1, f: ['back', 'core', 'posture'], t: 30, steps: ['Lie on your belly, hands under the shoulders, elbows tucked in.', 'Peel the chest up using your back muscles, not by pushing hard through the hands.', 'Keep the shoulders away from the ears. Lower slowly.'] },
  { id: 'locust', n: 'Locust', s: 'Salabhasana', lv: 2, f: ['back', 'glutes', 'posture'], t: 25, av: ['back'], steps: ['Lie face down, arms by the sides, forehead down.', 'Lift the chest and legs together, reaching the fingers toward your feet.', 'Look at the floor to keep the neck long. Release and rest.'] },
  { id: 'warrior1', n: 'Warrior I', s: 'Virabhadrasana I', lv: 1, f: ['legs', 'hips', 'shoulders'], t: 30, side: true, steps: ['Step one foot back, back foot angled out, front knee bent over the ankle.', 'Square the hips forward and reach both arms overhead.', 'Sink the hips low and keep the ribs soft.'] },
  { id: 'warrior2', n: 'Warrior II', s: 'Virabhadrasana II', lv: 1, f: ['legs', 'hips'], t: 30, side: true, steps: ['Open your stance wide, front knee bent over the ankle.', 'Arms extend long at shoulder height, gaze over the front hand.', 'Keep the torso stacked over the hips.'] },
  { id: 'triangle', n: 'Triangle', s: 'Trikonasana', lv: 2, f: ['hamstrings', 'back', 'legs'], t: 30, side: true, steps: ['From a wide stance, reach the front arm forward then hinge sideways.', 'Rest the lower hand on shin or block, top arm reaches up.', 'Keep both legs straight and the chest open.'] },
  { id: 'tree', n: 'Tree', s: 'Vrksasana', lv: 1, f: ['balance', 'legs', 'posture'], t: 30, side: true, steps: ['Stand on one leg and rest the other foot on your calf or inner thigh, never on the knee.', 'Hands at the chest or reach overhead.', 'Fix your eyes on one point and breathe steadily.'] },
  { id: 'chair', n: 'Chair pose', s: 'Utkatasana', lv: 1, f: ['legs', 'core', 'glutes'], t: 30, av: ['knees'], steps: ['Feet together or hip-width, bend the knees and sit the hips back.', 'Reach the arms overhead with shoulders relaxed.', 'Weight in the heels, chest lifted.'] },
  { id: 'plank', n: 'Plank', s: 'Phalakasana', lv: 2, f: ['core', 'shoulders'], t: 30, av: ['wrists'], steps: ['Hands under shoulders, body in one straight line from head to heels.', 'Draw the navel in, squeeze the thighs, press the floor away.', 'Drop the knees if the hips sag.'] },
  { id: 'sideplank', n: 'Side plank', s: 'Vasisthasana', lv: 2, f: ['core', 'shoulders'], t: 20, side: true, av: ['wrists', 'shoulders'], steps: ['From plank, turn to the edge of one foot and stack the feet.', 'Lift the hips and reach the top arm up. Keep the body long.', 'Lower the bottom knee to make it easier.'] },
  { id: 'boat', n: 'Boat', s: 'Navasana', lv: 2, f: ['core'], t: 25, av: ['back'], steps: ['Sit, lean back slightly and lift the feet so the shins are parallel to the floor.', 'Reach arms forward, keep the chest proud and spine long.', 'Bend the knees if the back rounds.'] },
  { id: 'bridge', n: 'Bridge', s: 'Setu Bandhasana', lv: 1, f: ['back', 'glutes', 'hips'], t: 30, steps: ['Lie on your back, knees bent, feet hip-width and close to the hips.', 'Press the feet down and lift the hips.', 'Keep knees tracking over the ankles, shoulders relaxed.'] },
  { id: 'lowlunge', n: 'Low lunge', s: 'Anjaneyasana', lv: 1, f: ['hips', 'legs'], t: 30, side: true, av: ['knees'], steps: ['Step one foot forward, lower the back knee to the floor (pad it with a blanket).', 'Sink the hips forward and lift the torso, arms overhead if comfortable.', 'Feel the stretch along the front of the back hip.'] },
  { id: 'pigeon', n: 'Pigeon', s: 'Eka Pada Rajakapotasana', lv: 2, f: ['hips', 'glutes'], t: 40, side: true, av: ['knees'], steps: ['From hands and knees, slide one knee forward behind the same-side wrist.', 'Extend the other leg back, square the hips and fold forward over the front leg.', 'Skip it if the knee complains, and try a reclined figure-four instead.'] },
  { id: 'seatedfold', n: 'Seated forward fold', s: 'Paschimottanasana', lv: 1, f: ['hamstrings', 'back', 'relax'], t: 40, steps: ['Sit with legs straight, flex the feet.', 'Hinge from the hips and reach toward your shins or feet.', 'Keep the spine long rather than forcing the head down.'] },
  { id: 'seatedtwist', n: 'Seated spinal twist', s: 'Ardha Matsyendrasana', lv: 1, f: ['back', 'posture', 'hips'], t: 30, side: true, steps: ['Sit tall, cross one foot over the opposite knee.', 'Hug the knee with the opposite arm and turn your chest toward the bent leg.', 'Lengthen on each inhale, twist a little more on each exhale.'] },
  { id: 'butterfly', n: 'Butterfly', s: 'Baddha Konasana', lv: 1, f: ['hips', 'relax'], t: 40, steps: ['Sit with the soles of the feet together and knees wide.', 'Hold the feet, lengthen the spine and fold slightly forward.', 'Let gravity open the hips. Support the knees with cushions if needed.'] },
  { id: 'happybaby', n: 'Happy baby', s: 'Ananda Balasana', lv: 1, f: ['hips', 'back', 'relax'], t: 40, steps: ['Lie on your back, hug the knees toward the armpits.', 'Hold the outer feet or ankles, knees wide.', 'Rock gently side to side to massage the lower back.'] },
  { id: 'suptwist', n: 'Reclined spinal twist', s: 'Supta Matsyendrasana', lv: 1, f: ['back', 'relax'], t: 30, side: true, steps: ['Lie on your back, hug one knee in, then guide it across your body.', 'Open the other arm to the side and look the opposite way.', 'Keep both shoulders heavy on the floor.'] },
  { id: 'legsup', n: 'Legs up the wall', s: 'Viparita Karani', lv: 1, f: ['relax', 'legs'], t: 60, steps: ['Sit sideways next to a wall and swing your legs up as you lie back.', 'Hips close to the wall, arms open, palms up.', 'Close your eyes and let the legs drain.'] },
  { id: 'savasana', n: 'Final relaxation', s: 'Savasana', lv: 1, f: ['relax'], t: 60, steps: ['Lie flat on your back, feet falling open, arms a little away from the body.', 'Release every muscle, let the breath become natural.', 'Stay still and soft until the timer ends.'] },
  { id: 'eagle', n: 'Eagle', s: 'Garudasana', lv: 2, f: ['balance', 'shoulders', 'hips'], t: 25, side: true, av: ['knees'], steps: ['Bend both knees slightly, wrap one leg over the other if you can.', 'Cross the arms, one elbow over the other, and lift the elbows.', 'Sink down and keep looking at one steady point.'] },
  { id: 'neck', n: 'Neck release', s: 'Seated side stretch', lv: 1, f: ['neck', 'shoulders', 'posture'], t: 25, side: true, steps: ['Sit tall and let one ear drop toward the same shoulder.', 'Rest one hand lightly on the head, no pulling.', 'Keep the opposite shoulder heavy and breathe.'] },
  { id: 'thread', n: 'Thread the needle', s: 'Parsva Balasana', lv: 1, f: ['shoulders', 'back', 'posture'], t: 30, side: true, steps: ['From hands and knees, slide one arm under the chest, palm up.', 'Lower the shoulder and ear to the floor.', 'The other hand can walk forward or press into the floor.'] },
  { id: 'cowface', n: 'Cow-face arms', s: 'Gomukhasana arms', lv: 1, f: ['shoulders', 'posture'], t: 25, side: true, steps: ['Reach one arm up and bend the elbow so the hand drops behind the head.', 'Bring the other arm behind the back and try to clasp the fingers, or hold a strap or towel.', 'Lift the chest and keep the head upright.'] },
  { id: 'garland', n: 'Deep squat', s: 'Malasana', lv: 1, f: ['hips', 'legs', 'glutes'], t: 30, av: ['knees'], steps: ['Feet slightly wider than hips, toes out. Lower into a deep squat.', 'Press the elbows into the knees with hands in prayer position.', 'Heels can rest on a folded blanket if they lift.'] },
  { id: 'widefold', n: 'Wide-leg forward fold', s: 'Prasarita Padottanasana', lv: 1, f: ['hamstrings', 'back'], t: 35, steps: ['Stand with feet wide, parallel, hands on hips.', 'Hinge forward with a flat back, then lower the hands to the floor or blocks.', 'Let the head hang and breathe.'] },
];
const YMAP = Object.fromEntries(YOGA.map(p => [p.id, p]));

/* Yoga flows: [poseId, seconds]. Poses marked side run twice (right, then left). */
const FLOWS = [
  { id: 'morning', n: 'Morning wake-up', lv: 1, tags: ['mobility', 'posture', 'full'], d: 'A gentle full-body start to the day.', items: [['mountain', 30], ['catcow', 45], ['downdog', 40], ['lowlunge', 30], ['forwardfold', 30], ['chair', 30], ['mountain', 20]] },
  { id: 'back', n: 'Back relief', lv: 1, tags: ['back', 'posture', 'core'], d: 'Eases a stiff back and spine.', items: [['catcow', 45], ['child', 40], ['sphinx', 40], ['cobra', 30], ['thread', 30], ['suptwist', 30], ['bridge', 30], ['happybaby', 40]] },
  { id: 'desk', n: 'Desk reset', lv: 1, tags: ['shoulders', 'posture', 'mobility', 'back'], d: 'For long hours of sitting. Neck, shoulders and spine.', items: [['neck', 25], ['cowface', 25], ['catcow', 40], ['thread', 30], ['seatedtwist', 30], ['child', 40]] },
  { id: 'core', n: 'Core and balance', lv: 2, tags: ['core', 'posture'], d: 'Builds trunk strength and steadiness.', items: [['chair', 30], ['plank', 30], ['sideplank', 20], ['boat', 25], ['bridge', 30], ['tree', 30], ['child', 30]] },
  { id: 'hips', n: 'Hips and hamstrings', lv: 1, tags: ['legs', 'glutes', 'mobility'], d: 'Opens tight hips after long sits or leg day.', items: [['lowlunge', 35], ['pigeon', 40], ['garland', 30], ['butterfly', 40], ['seatedfold', 40], ['widefold', 35]] },
  { id: 'legs', n: 'Legs and balance', lv: 1, tags: ['legs', 'glutes', 'full'], d: 'Standing strength, steady breathing.', items: [['mountain', 20], ['warrior1', 30], ['warrior2', 30], ['triangle', 30], ['chair', 30], ['tree', 30], ['forwardfold', 30]] },
  { id: 'power', n: 'Strength flow', lv: 2, tags: ['core', 'shoulders', 'full', 'legs'], d: 'A sturdier flow that builds heat and holds.', items: [['chair', 30], ['warrior1', 30], ['warrior2', 30], ['plank', 30], ['downdog', 40], ['cobra', 25], ['boat', 25], ['bridge', 30], ['savasana', 40]] },
  { id: 'wind', n: 'Evening wind-down', lv: 1, tags: ['relax', 'mobility'], d: 'Slow stretches and rest to end the day.', items: [['child', 45], ['happybaby', 45], ['suptwist', 40], ['butterfly', 45], ['legsup', 90], ['savasana', 90]] },
  { id: 'cooldown', n: 'Quick cool-down', lv: 1, tags: ['relax', 'mobility'], d: 'About four minutes after lifting.', items: [['forwardfold', 30], ['lowlunge', 25], ['child', 40], ['suptwist', 30], ['savasana', 30]] },
];
const FMAP = Object.fromEntries(FLOWS.map(f => [f.id, f]));
const flowSecs = f => f.items.reduce((a, [id, s]) => a + s * (YMAP[id].side ? 2 : 1), 0);
const flowMins = f => Math.max(1, Math.round(flowSecs(f) / 60));
