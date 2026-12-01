/* Exercise library for knee rehab (meniscus repair / ACL reconstruction / other knee surgery).
   Stages are only a rough guide - the surgeon and physiotherapist decide what and when.
   d = [reps, sets, up s, hold s, down s, rest s] */
(() => {
  'use strict';

  const CATS = [
    { id: 'rom', name: 'Range of motion' },
    { id: 'quad', name: 'Quadriceps' },
    { id: 'ham', name: 'Hamstrings' },
    { id: 'hip', name: 'Hip & glutes' },
    { id: 'calf', name: 'Calf & ankle' },
    { id: 'bal', name: 'Balance & function' },
    { id: 'stretch', name: 'Stretches' },
  ];

  const STAGES = [
    { id: 'early', name: 'Early (0–6 wks)' },
    { id: 'mid', name: 'Mid (6–12 wks)' },
    { id: 'late', name: 'Late (12+ wks)' },
  ];

  const X = (id, name, alias, cat, stage, focus, anim, d, how, intro, coach, caution = '') =>
    ({ id, name, alias, cat, stage, focus, anim, d, how, intro, coach, caution });

  const LIB = [
    /* ---------- Range of motion ---------- */
    X('heel-slides', 'Heel slides', ['heel slides', 'heel slide'], 'rom', 'early',
      'Hamstrings and hip flexors, which bend the knee', 'heelSlide', [10, 2, 3, 2, 3, 30],
      'Lie on your back. Keep the heel on the bed and slowly slide it towards your buttock, then slide it back.',
      'Slide your heel slowly. Bend the knee only as far as your physio allowed.',
      ['Keep your heel on the bed and slide it back', 'Bend only as far as is comfortable', 'Keep the knee pointing at the ceiling',
        'Breathe out as you bend', 'Slide back slowly, do not let it drop'],
      'Stay inside the knee-bend limit set by your surgeon or physio. After a meniscus repair this is often 90° in the first weeks.'),

    X('seated-flexion', 'Seated knee bends (chair slides)', ['seated knee flexion', 'chair slides', 'sitting knee bend'], 'rom', 'early',
      'Hamstrings, the back of the thigh', 'seatedFlex', [10, 2, 3, 3, 3, 30],
      'Sit on a chair. Slide the foot back under the chair as far as is comfortable, hold, then slide it forward.',
      'Slide the foot back slowly. Feel the back of your thigh work.',
      ['Slide your foot back under the chair', 'Keep your thigh still on the seat', 'Hold the bend, breathe out',
        'Back of the thigh is doing the work', 'Return slowly, stay in control'],
      'Do not go past the bend limit given by your physio.'),

    X('heel-prop', 'Heel prop (knee straightening)', ['heel prop', 'extension stretch', 'passive extension'], 'rom', 'early',
      'Back of the knee and hamstrings, letting the knee straighten', 'heelProp', [5, 2, 3, 20, 3, 20],
      'Lie on your back with a rolled towel under your heel. Relax the thigh and let the knee sink straight. Do not push.',
      'Relax and let gravity straighten your knee.',
      ['Relax the thigh, let the knee sink down', 'Breathe slowly and let go', 'Feel a gentle stretch behind the knee',
        'Do not force it, just relax', 'Keep the toes pointing up'],
      'A gentle stretch only. Stop if you feel sharp pain.'),

    X('patellar-mob', 'Kneecap (patellar) mobilisation', ['patellar mobilisation', 'kneecap glide', 'patella mobs'], 'rom', 'early',
      'Kneecap mobility', null, [10, 2, 2, 1, 2, 15],
      'Sit with the knee straight and thigh relaxed. Gently glide the kneecap side to side and up and down with your fingers.',
      'Relax the thigh completely. Move the kneecap gently with your fingers.',
      ['Keep the thigh relaxed', 'Gentle pressure only', 'Glide the kneecap slowly', 'Breathe and stay relaxed'],
      'Only do this if your physio has shown you how. Keep it gentle.'),

    /* ---------- Quadriceps ---------- */
    X('static-quads', 'Static quads (SQ)', ['SQ', 'static quads', 'quad set', 'quads set', 'isometric quads'], 'quad', 'early',
      'Quadriceps, the front of the thigh', 'quadSet', [10, 3, 1, 5, 1, 20],
      'Lie on your back with the leg straight and toes pulled up. Tighten the thigh and press the back of the knee flat into the bed.',
      'Focus on the muscle on the front of your thigh.',
      ['Feel the front of your thigh tighten', 'Press the back of your knee flat into the bed', 'Pull your toes towards you',
        'Only the thigh works, keep the hip relaxed', 'Squeeze a little harder, keep breathing'],
      'Do not hold your breath.'),

    X('short-arc-quads', 'Short arc quads (towel roll under knee)', ['SAQ', 'short arc quad', 'short arc quads'], 'quad', 'early',
      'Quadriceps, the front of the thigh', 'sacq', [10, 3, 2, 3, 2, 30],
      'Lie on your back with a rolled towel under the knee. Straighten the knee by lifting the foot, keep the thigh on the towel.',
      'Lift the foot by straightening the knee. Focus on the front of the thigh.',
      ['Tighten the thigh first, then lift the foot', 'Straighten the knee fully', 'Keep the thigh resting on the towel',
        'Hold it straight, thigh muscle tight', 'Lower slowly, do not drop'],
      'After ACL reconstruction, add no ankle weight unless your physio says so.'),

    X('dynamic-quads', 'Dynamic quads (DQ) – seated knee straightening', ['DQ', 'dynamic quads', 'knee extension', 'long arc quad', 'LAQ'], 'quad', 'early',
      'Quadriceps, the front of the thigh', 'seatedExt', [10, 2, 2, 3, 2, 30],
      'Sit on a chair with the back supported. Slowly straighten the knee, hold, then lower with control.',
      'Straighten the knee slowly. Feel the front of the thigh work.',
      ['Tighten the thigh and straighten the knee', 'Pull the toes up towards you', 'Hold the knee fully straight',
        'Squeeze the front of the thigh', 'Lower slowly, control all the way down'],
      'Use only the range and weight your physio allows. After ACL reconstruction, avoid adding resistance early on.'),

    X('tke', 'Terminal knee extension (TKE) with band', ['TKE', 'terminal knee extension'], 'quad', 'mid',
      'Quadriceps, mainly the inner part just above the knee', 'tke', [12, 3, 2, 3, 2, 30],
      'Stand with a resistance band looped behind the knee. Start with the knee slightly bent, then straighten fully against the band.',
      'Straighten the knee fully. Feel the thigh just above the knee tighten.',
      ['Push the knee back against the band', 'Lock the knee fully straight', 'Squeeze the front of the thigh',
        'Keep your body tall, do not lean', 'Let the knee bend back slowly'],
      'Hold on to a support for balance.'),

    X('mini-squat', 'Mini squats (0–45°)', ['mini squat', 'partial squat', 'squat'], 'quad', 'mid',
      'Quadriceps and glutes', 'miniSquat', [10, 3, 3, 1, 3, 30],
      'Stand with feet hip-width apart. Sit your hips back and bend the knees a little, keep the knees in line with the toes, then stand up.',
      'Sit back and down slowly. Feel the thighs and buttocks work together.',
      ['Sit your hips back like sitting on a chair', 'Keep your knees in line with your toes', 'Weight through the whole foot',
        'Push the floor away as you stand', 'Squeeze the buttocks at the top'],
      'Keep the bend shallow. After meniscus repair, avoid deep bending until your surgeon clears it.'),

    X('wall-slide', 'Wall slides', ['wall slide', 'wall sit', 'wall squat'], 'quad', 'mid',
      'Quadriceps and glutes', 'wallSquat', [10, 3, 3, 3, 3, 30],
      'Lean your back on a wall with feet a step forward. Slide down a little, hold, then slide back up.',
      'Slide down slowly with your back on the wall. Feel the thighs working.',
      ['Keep your back flat on the wall', 'Slide down slowly', 'Hold it, thighs are working', 'Keep the knees over your ankles',
        'Press through your heels to rise'],
      'Keep within the bend limit your physio gave you.'),

    X('step-up', 'Forward step-ups', ['step up', 'step ups'], 'quad', 'mid',
      'Quadriceps and glutes of the stepping leg', 'stepUp', [10, 3, 2, 1, 2, 45],
      'Place the foot on a low step. Push through that heel to stand up fully, then lower the other foot slowly back down.',
      'Push through the heel of the leg on the step. Feel the thigh and buttock.',
      ['Push through the heel on the step', 'Stand tall, squeeze the buttock', 'Keep the knee over the toes',
        'Do not push off the back foot', 'Control the way down'],
      'Use a low step and a handrail first.'),

    X('lunge', 'Forward lunges / split squats', ['lunge', 'split squat', 'lunges'], 'quad', 'late',
      'Quadriceps and glutes of the front leg', 'lunge', [10, 3, 3, 1, 3, 45],
      'Take a step forward. Lower straight down, keep the front knee over the toes, then push back up.',
      'Lower straight down. Feel the front thigh and buttock.',
      ['Lower straight down, chest tall', 'Front knee over the middle toes', 'Push through the front heel',
        'Keep your hips level', 'Drive up smoothly'],
      'Only start when your physio says you are ready for this load.'),

    /* ---------- Hamstrings ---------- */
    X('static-hams', 'Static hamstrings (SH)', ['SH', 'static hamstrings', 'static hams', 'hamstring set', 'heel dig'], 'ham', 'early',
      'Hamstrings, the back of the thigh', 'hamSet', [10, 3, 1, 5, 1, 20],
      'Lie on your back with the knee slightly bent and the heel on the bed. Press the heel down into the bed and tighten the back of the thigh.',
      'Focus on the muscle at the back of your thigh.',
      ['Press your heel into the bed', 'Feel the back of the thigh tighten', 'Do not lift the hip',
        'Hold steady, keep breathing', 'Squeeze a little harder'],
      'Do not hold your breath.'),

    X('prone-knee-bend', 'Prone knee bend (PKB)', ['PKB', 'prone knee bend', 'prone hamstring curl'], 'ham', 'early',
      'Hamstrings, the back of the thigh', 'proneBend', [10, 2, 3, 2, 3, 30],
      'Lie on your stomach. Slowly bend the knee to bring the heel towards the buttock, hold, then lower slowly.',
      'Bend the knee slowly. Feel the back of your thigh work.',
      ['Bring your heel towards your buttock', 'Back of the thigh is working', 'Keep your hips down on the bed',
        'Hold the bend, breathe out', 'Lower slowly, no dropping'],
      'Stop at the bend limit given by your physio.'),

    X('standing-curl', 'Standing hamstring curl', ['standing hamstring curl', 'standing curl'], 'ham', 'mid',
      'Hamstrings, the back of the thigh', 'standCurl', [10, 3, 2, 2, 2, 30],
      'Stand tall holding a support. Bend one knee to bring the heel up behind you without moving the thigh.',
      'Lift your heel behind you. Keep the thigh still.',
      ['Bring the heel up behind you', 'Keep both knees together', 'Back of the thigh is working', 'Do not arch your back',
        'Lower slowly'],
      'Hold on for balance.'),

    X('hinge', 'Single-leg hip hinge (RDL)', ['single leg rdl', 'hip hinge', 'rdl'], 'ham', 'late',
      'Hamstrings and glutes of the standing leg', 'hinge', [10, 3, 3, 1, 3, 45],
      'Stand on one leg with a soft knee. Tip forward from the hips while the other leg goes back, then return.',
      'Hinge from the hips. Feel the back of the standing leg stretch and work.',
      ['Hinge from the hips, back straight', 'Feel the back of the leg working', 'Keep the hips level',
        'Squeeze the buttock to come up', 'Slow and controlled'],
      'Only when your physio clears single-leg strengthening.'),

    /* ---------- Hip & glutes ---------- */
    X('bridge', 'Bridging (hip lifts)', ['bridging', 'bridge', 'glute bridge'], 'hip', 'early',
      'Glutes and hamstrings', 'bridge', [10, 3, 2, 3, 2, 30],
      'Lie on your back with both knees bent and feet flat. Squeeze the buttocks and lift the hips, hold, then lower slowly.',
      'Lift with your buttocks. Feel the glutes squeeze.',
      ['Squeeze your buttocks and lift', 'Push through both heels', 'Keep your hips level',
        'Do not arch your lower back', 'Lower one bone at a time'],
      'Keep the knee bend comfortable.'),

    X('ul-bridge', 'Single-leg bridge (UL bridging)', ['UL bridging', 'unilateral bridging', 'single leg bridge', 'ul bridge'], 'hip', 'mid',
      'Glutes and hamstrings of the supporting leg', 'ulBridge', [10, 3, 2, 3, 2, 45],
      'Lie on your back with one foot flat and the other leg held straight. Lift the hips using the supporting leg, hold, then lower.',
      'Lift using the leg on the bed. Keep the hips level.',
      ['Push through the heel on the bed', 'Squeeze the buttock of that side', 'Keep your hips level, do not twist',
        'Hold the other leg straight', 'Lower with control'],
      'Start with two-leg bridges until this feels easy.'),

    X('slr-flex', 'Straight leg raise – forward (SLR)', ['SLR', 'straight leg raise', 'slr flexion'], 'hip', 'early',
      'Quadriceps and hip flexors', 'slr', [10, 2, 2, 3, 2, 45],
      'Lie on your back with the other knee bent. Tighten the thigh, then lift the straight leg to the height of the bent knee.',
      'Tighten the thigh first, then lift. Keep the knee straight.',
      ['Tighten the thigh before you lift', 'Keep the knee fully straight', 'Lift to the height of the other knee',
        'Hold it, thigh stays tight', 'Lower slowly'],
      'If the knee bends or the thigh shakes, stop and rest.'),

    X('slr-abd', 'Side-lying leg raise – out (SLR abduction)', ['SLR abduction', 'side lying hip abduction', 'side leg raise'], 'hip', 'early',
      'Gluteus medius, the side of the hip', 'sideLegRaise', [10, 2, 2, 2, 2, 45],
      'Lie on your side with the bottom knee bent. Keep the top leg straight and lift it up and slightly back, then lower.',
      'Lift from the side of your hip. Keep the toes pointing forward.',
      ['Lift from the side of your hip', 'Toes point forward, not up', 'Do not roll backwards',
        'Keep the knee straight', 'Lower slowly'],
      'Small, controlled movement.'),

    X('slr-add', 'Inner thigh leg raise (SLR adduction)', ['SLR adduction', 'adductor raise'], 'hip', 'early',
      'Adductors, the inner thigh', 'adductionRaise', [10, 2, 2, 2, 2, 45],
      'Lie on your side with the top leg bent in front. Lift the bottom straight leg up, hold, then lower.',
      'Lift the bottom leg using your inner thigh.',
      ['Lift with your inner thigh', 'Keep the knee straight', 'Do not roll your body',
        'Hold it, feel the inside of the thigh', 'Lower slowly'],
      'Keep the movement small and slow.'),

    X('slr-ext', 'Prone leg lift – back (SLR extension)', ['SLR extension', 'prone leg lift', 'hip extension'], 'hip', 'early',
      'Glutes and the back of the thigh', 'proneLegLift', [10, 2, 2, 2, 2, 45],
      'Lie on your stomach. Tighten the buttock and lift the straight leg a little off the bed, then lower.',
      'Squeeze your buttock to lift the leg.',
      ['Squeeze the buttock to lift', 'Keep the knee straight', 'Lift a little, not high',
        'Do not arch your lower back', 'Lower slowly'],
      'Use this only if your physio allows lying on your stomach.'),

    X('sup-hip-abd', 'Supine hip abduction (leg slide out)', ['Sup hip abd', 'supine hip abduction', 'hip abduction lying'], 'hip', 'early',
      'Hip abductors, the side of the hip', 'supAbd', [10, 2, 2, 2, 2, 30],
      'Lie on your back with legs straight and toes up. Slide the leg out to the side, then bring it back.',
      'Slide the leg out. Feel the side of your hip.',
      ['Slide the leg out to the side', 'Keep the toes pointing up', 'Feel the side of your hip working',
        'Do not twist the knee', 'Slide back slowly'],
      'Keep the toes pointing to the ceiling.'),

    X('ball-squeeze', 'Ball squeeze (inner thigh)', ['adductor squeeze', 'ball squeeze', 'pillow squeeze'], 'hip', 'early',
      'Adductors, the inner thigh', 'ballSqueeze', [10, 3, 1, 5, 1, 20],
      'Lie on your back with the knees bent and a ball or pillow between the knees. Squeeze, hold, then relax.',
      'Squeeze with your inner thighs.',
      ['Squeeze the ball with your inner thighs', 'Keep your hips level', 'Feel the inside of the thigh working',
        'Keep breathing as you squeeze', 'Release slowly'],
      'Squeeze gently at first.'),

    X('clamshell', 'Clamshells', ['clamshell', 'clam shells'], 'hip', 'mid',
      'Glute muscles at the side of the hip', 'clamshell', [12, 3, 2, 2, 2, 30],
      'Lie on your side with knees bent and feet together. Keep the feet touching and open the top knee, then close.',
      'Open the top knee like a clam. Feel the side of the buttock.',
      ['Keep your feet together and open the knee', 'Do not roll your hips back', 'Feel the side of the buttock work',
        'Hold it open', 'Close slowly'],
      'Keep the hips stacked and still.'),

    X('stand-abd', 'Standing hip abduction', ['standing hip abduction', 'standing leg raise side'], 'hip', 'mid',
      'Gluteus medius, the side of the hip', 'standAbd', [10, 3, 2, 1, 2, 30],
      'Stand tall holding a support. Lift the leg out to the side with the toes forward, then lower.',
      'Lift the leg out to the side. Keep your body upright.',
      ['Lift straight out to the side', 'Keep your body upright', 'Toes point forward',
        'Feel the side of the hip working', 'Lower with control'],
      'Hold on for balance.'),

    X('side-step', 'Side steps with band', ['side steps', 'lateral band walk', 'monster walk'], 'hip', 'mid',
      'Gluteus medius, the side of the hip', 'standAbd', [10, 3, 2, 0, 2, 30],
      'Place a band above the knees. Take small steps to the side, keeping the knees apart and toes forward.',
      'Take small side steps. Keep tension on the band.',
      ['Push the knees out against the band', 'Small steps, toes forward', 'Stay low, chest tall',
        'Feel the side of the hips', 'Do not let the feet touch'],
      'Keep the knees in line with the toes.'),

    X('march', 'Standing knee lifts (march)', ['march', 'standing knee lift', 'hip flexion standing'], 'hip', 'mid',
      'Hip flexors and core', 'march', [10, 3, 2, 2, 2, 30],
      'Stand tall near a support. Lift one knee up to hip height, hold, then lower with control.',
      'Lift the knee up. Stand tall on the other leg.',
      ['Lift the knee to hip height', 'Stand tall, do not lean', 'Squeeze the standing buttock',
        'Hold steady', 'Lower slowly'],
      'Hold on for balance.'),

    /* ---------- Calf & ankle ---------- */
    X('ankle-pumps', 'Ankle pumps & toe movements (ATMS)', ['ATMS', 'ATM', 'ankle toe movements', 'ankle pumps', 'ankle pump'], 'calf', 'early',
      'Calf and ankle muscles', 'anklePump', [20, 3, 1, 0, 1, 20],
      'Lie or sit with the leg supported. Pull the foot and toes up towards you, then point them away, like pressing a pedal.',
      'Focus on your calf and ankle. Move only the foot.',
      ['Pull your toes up towards your nose', 'Now point them away, feel the calf', 'Move through the full range',
        'Wiggle the toes at the end', 'Keep the knee relaxed'],
      'Move gently and stay pain-free. Repeat often through the day to help circulation.'),

    X('heel-raise', 'Heel raises (calf raises)', ['heel raise', 'calf raise', 'calf raises'], 'calf', 'mid',
      'Calf muscles', 'heelRaise', [12, 3, 2, 2, 2, 30],
      'Stand tall holding a support. Rise up on to the balls of the feet, hold, then lower slowly.',
      'Rise up on your toes. Feel the calf muscles.',
      ['Rise up as high as you can', 'Feel the calf squeeze', 'Keep the ankles straight, not rolling',
        'Hold at the top', 'Lower slowly'],
      'Hold on for balance.'),

    X('single-heel-raise', 'Single-leg calf raise', ['single leg calf raise', 'single heel raise'], 'calf', 'late',
      'Calf muscles of one leg', 'heelRaise', [10, 3, 3, 2, 3, 45],
      'Stand on one leg with light support. Rise up on to the ball of the foot, hold, then lower slowly.',
      'Rise up on one leg. Feel the calf.',
      ['Rise up slowly as high as you can', 'Keep the ankle straight', 'Squeeze the calf at the top',
        'Lower very slowly', 'Use the support only for balance'],
      'Progress to this only when two-leg raises feel easy.'),

    /* ---------- Balance & function ---------- */
    X('weight-shift', 'Weight shifting', ['weight shift', 'weight shifting'], 'bal', 'early',
      'Hip and thigh stabilisers', 'weightShift', [10, 2, 3, 1, 3, 30],
      'Stand with feet hip-width apart. Slowly shift your weight from one leg to the other, then back.',
      'Shift your weight slowly. Feel both legs take the load.',
      ['Shift slowly to the operated leg', 'Keep your hips level', 'Stay tall, do not lean',
        'Feel the leg taking your weight', 'Shift back smoothly'],
      'Only as much weight as your physio allows.'),

    X('sit-stand', 'Sit-to-stand (chair)', ['sit to stand', 'chair stand'], 'bal', 'early',
      'Quadriceps and glutes', 'sitStand', [10, 3, 3, 1, 3, 45],
      'Sit near the front of a chair. Lean forward, stand up using both legs, then sit back down slowly.',
      'Stand up using both legs. Feel the thighs and buttocks.',
      ['Lean forward and push through your heels', 'Use both legs equally', 'Stand fully tall',
        'Squeeze your buttocks at the top', 'Sit down slowly and controlled'],
      'Use a higher seat if bending feels too deep.'),

    X('single-leg-balance', 'Single-leg balance', ['single leg balance', 'single leg stance'], 'bal', 'mid',
      'Stabiliser muscles of the standing leg', 'slStance', [5, 3, 1, 20, 1, 30],
      'Stand near a support. Lift one foot a little off the floor and balance on the other leg.',
      'Stand tall and steady. Feel the whole leg working to hold you.',
      ['Keep the knee soft, not locked', 'Level hips, stand tall', 'Eyes on a fixed point',
        'Feel the leg working to hold you', 'Breathe and stay steady'],
      'Stay next to a support at first.'),

    /* ---------- Stretches ---------- */
    X('calf-stretch', 'Calf stretch (towel)', ['calf stretch', 'towel calf stretch'], 'stretch', 'early',
      'Calf muscles', null, [3, 2, 2, 20, 2, 15],
      'Sit with the leg straight. Loop a towel around the foot and gently pull the toes towards you until you feel a stretch in the calf.',
      'Gently pull the toes towards you. Feel the stretch in the calf.',
      ['Gentle pull, feel the stretch in the calf', 'Keep the knee straight', 'Breathe slowly and relax into it'],
      'A gentle stretch only.'),

    X('ham-stretch', 'Hamstring stretch (lying, towel)', ['hamstring stretch', 'lying hamstring stretch'], 'stretch', 'mid',
      'Hamstrings, the back of the thigh', 'hamStretch', [3, 2, 3, 20, 3, 15],
      'Lie on your back. Loop a towel around the foot and raise the leg, straightening the knee until you feel a stretch behind the thigh.',
      'Straighten the knee gently. Feel the stretch behind the thigh.',
      ['Gently straighten the knee', 'Feel the stretch in the back of the thigh', 'Keep the other leg relaxed',
        'Breathe slowly and ease into it'],
      'A mild stretch only, never sharp pain.'),

    X('quad-stretch', 'Quadriceps stretch (standing)', ['quad stretch', 'standing quad stretch'], 'stretch', 'late',
      'Quadriceps, the front of the thigh', 'quadStretch', [3, 2, 3, 20, 3, 15],
      'Stand holding a support. Bend the knee and hold the foot or a towel behind you, keeping the knees together.',
      'Gently bring the heel back. Feel the stretch on the front of the thigh.',
      ['Keep your knees together', 'Feel the stretch down the front of the thigh', 'Stand tall, tuck the tailbone',
        'Breathe slowly and hold'],
      'Only when your physio confirms the knee can bend this far.'),
  ];

  window.LIB = LIB;
  window.LIB_CATS = CATS;
  window.LIB_STAGES = STAGES;
  window.libById = id => LIB.find(e => e.id === id);
})();
