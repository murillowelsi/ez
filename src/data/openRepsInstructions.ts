/**
 * The name of each animated exercise and how to do it, in the app's two languages. Shortened from the
 * OpenReps / free-exercise-db texts (public domain); the Portuguese is our own.
 */
export const openRepsInstructions: Record<string, { name: { en: string; pt: string }; en: string[]; pt: string[] }> = {
  "ab-roller": {
    name: {"en": "Ab Roller", "pt": "Roda abdominal"},
    en: ["Kneel on the floor and hold the wheel under your shoulders.", "Roll forward with your abs tight, as far as you can without arching your back.", "Pull the wheel back to the start."],
    pt: ["Ajoelhe no chão e segure a roda embaixo dos ombros.", "Role para a frente com o abdômen firme, até onde conseguir sem arquear as costas.", "Puxe a roda de volta até o início."],
  },
  "air-bike": {
    name: {"en": "Air Bike", "pt": "Abdominal bicicleta"},
    en: ["Lie on your back with your hands beside your head, shoulders off the floor and knees bent.", "Bring one knee towards the opposite elbow while you straighten the other leg.", "Change sides in a steady rhythm, without pulling your neck."],
    pt: ["Deite de costas com as mãos ao lado da cabeça, ombros fora do chão e joelhos dobrados.", "Leve um joelho em direção ao cotovelo oposto enquanto estica a outra perna.", "Troque de lado em ritmo constante, sem puxar o pescoço."],
  },
  "alternate-dumbbell-curl": {
    name: {"en": "Dumbbell Alternate Bicep Curl", "pt": "Rosca alternada com halteres"},
    en: ["Stand with a dumbbell in each hand, arms straight by your sides.", "Lift one dumbbell to your shoulder, turning your palm up, without moving your upper arm.", "Lower slowly and repeat with the other arm."],
    pt: ["Em pé, segure um halter em cada mão, braços esticados ao lado do corpo.", "Suba um halter até o ombro, girando a palma para cima, sem mover a parte de cima do braço.", "Desça devagar e repita com o outro braço."],
  },
  "alternate-dumbbell-front-raise": {
    name: {"en": "Front Dumbbell Raise", "pt": "Elevação frontal alternada"},
    en: ["Stand with the dumbbells in front of your thighs, palms facing you.", "Raise one arm in front of you to shoulder height, elbow slightly bent.", "Lower slowly and repeat with the other arm."],
    pt: ["Em pé, segure os halteres na frente das coxas, palmas para você.", "Suba um braço à frente até a altura do ombro, cotovelo levemente dobrado.", "Desça devagar e repita com o outro braço."],
  },
  "alternate-hammer-curl": {
    name: {"en": "Alternate Hammer Curl", "pt": "Rosca martelo alternada"},
    en: ["Stand with a dumbbell in each hand, palms facing your body.", "Lift one dumbbell to your shoulder without turning your hand.", "Lower slowly and repeat with the other arm."],
    pt: ["Em pé, segure um halter em cada mão, palmas voltadas para o corpo.", "Suba um halter até o ombro, sem girar a mão.", "Desça devagar e repita com o outro braço."],
  },
  "ankle-circles": {
    name: {"en": "Ankle Circles", "pt": "Círculos com o tornozelo"},
    en: ["Sit on the floor with one leg stretched out and a small roll under that ankle.", "Draw slow, wide circles with your foot, moving only the ankle.", "Do the same number in the other direction, then change legs."],
    pt: ["Sente no chão com uma perna esticada e um rolinho embaixo desse tornozelo.", "Faça círculos lentos e amplos com o pé, movendo só o tornozelo.", "Repita o mesmo número no outro sentido e troque de perna."],
  },
  "ankle-plantar-flexion": {
    name: {"en": "Ankle Plantar Flexion", "pt": "Flexão plantar do tornozelo"},
    en: ["Sit on the floor with one leg stretched out, a small roll under that ankle and your toes pointing up.", "Push your foot forward, as if pressing a pedal.", "Return slowly to the start. Finish the set and change legs."],
    pt: ["Sente no chão com uma perna esticada, um rolinho embaixo do tornozelo e os dedos apontando para cima.", "Empurre o pé para a frente, como se pisasse em um pedal.", "Volte devagar ao início. Termine a série e troque de perna."],
  },
  "arnold-press": {
    name: {"en": "Arnold Dumbbell Press", "pt": "Desenvolvimento Arnold"},
    en: ["Sit with the dumbbells in front of your shoulders, palms facing you.", "Push them up while opening your elbows and turning your palms forward.", "Reverse the movement slowly until your palms face you again."],
    pt: ["Sente com os halteres na frente dos ombros, palmas para você.", "Empurre para cima abrindo os cotovelos e girando as palmas para a frente.", "Faça o caminho inverso devagar até as palmas voltarem para você."],
  },
  "barbell-bench-press": {
    name: {"en": "Barbell Bench Press - Medium Grip", "pt": "Supino reto com barra"},
    en: ["Lie on the bench and hold the bar a little wider than your shoulders, arms straight over your chest.", "Lower the bar with control until it touches the middle of your chest.", "Push it back up until your arms are straight."],
    pt: ["Deite no banco e segure a barra um pouco além da largura dos ombros, braços esticados acima do peito.", "Desça a barra com controle até encostar no meio do peito.", "Empurre de volta até esticar os braços."],
  },
  "barbell-curl": {
    name: {"en": "Barbell Curl", "pt": "Rosca direta com barra"},
    en: ["Stand tall and hold the bar at shoulder width, palms facing forward, elbows by your sides.", "Bend your elbows and lift the bar to shoulder height without moving your upper arms.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure a barra na largura dos ombros, palmas para a frente e cotovelos junto ao corpo.", "Dobre os cotovelos e suba a barra até a altura dos ombros, sem mover a parte de cima dos braços.", "Desça devagar até esticar os braços."],
  },
  "barbell-deadlift": {
    name: {"en": "Barbell Deadlift", "pt": "Levantamento terra"},
    en: ["Stand with the bar over the middle of your feet. Bend your hips and knees and grip it just outside your legs.", "With your back straight and chest up, push the floor away and stand up, keeping the bar close to your body.", "Push your hips back and lower the bar to the floor with control."],
    pt: ["Fique com a barra sobre o meio dos pés. Dobre quadril e joelhos e segure-a por fora das pernas.", "Com as costas retas e o peito aberto, empurre o chão e fique em pé, com a barra perto do corpo.", "Leve o quadril para trás e desça a barra até o chão com controle."],
  },
  "barbell-floor-press": {
    name: {"en": "Floor Press", "pt": "Supino no chão com barra"},
    en: ["Lie on the floor with your knees bent and hold the bar over your chest, arms straight.", "Lower the bar until your upper arms touch the floor.", "Pause for a moment and push back up."],
    pt: ["Deite no chão com os joelhos dobrados e segure a barra acima do peito, braços esticados.", "Desça a barra até os braços encostarem no chão.", "Pare um instante e empurre de volta."],
  },
  "barbell-glute-bridge": {
    name: {"en": "Barbell Glute Bridge", "pt": "Ponte de glúteos com barra"},
    en: ["Lie on your back, knees bent and feet flat, with the padded bar over your hips.", "Push through your heels and lift your hips until your body is in line from shoulders to knees.", "Squeeze your glutes for a moment and lower slowly."],
    pt: ["Deite de costas, joelhos dobrados e pés no chão, com a barra acolchoada sobre o quadril.", "Empurre com os calcanhares e suba o quadril até alinhar ombros e joelhos.", "Contraia os glúteos um instante e desça devagar."],
  },
  "barbell-hack-squat": {
    name: {"en": "Barbell Hack Squat", "pt": "Agachamento hack com barra"},
    en: ["Stand and hold the bar behind your legs with your arms straight.", "Bend your knees and hips and lower the bar close to your legs, back straight.", "Push through your feet and stand up."],
    pt: ["Em pé, segure a barra atrás das pernas com os braços esticados.", "Dobre joelhos e quadril e desça a barra rente às pernas, com as costas retas.", "Empurre o chão e fique em pé."],
  },
  "barbell-hip-thrust": {
    name: {"en": "Barbell Hip Thrust", "pt": "Elevação de quadril com barra"},
    en: ["Rest your upper back on the bench, with the padded bar over your hips and your feet flat on the floor.", "Push through your heels and lift your hips until your body is in line from shoulders to knees.", "Squeeze your glutes for a moment and lower slowly."],
    pt: ["Apoie a parte alta das costas no banco, com a barra acolchoada sobre o quadril e os pés no chão.", "Empurre com os calcanhares e suba o quadril até alinhar ombros, quadril e joelhos.", "Contraia os glúteos por um instante e desça devagar."],
  },
  "barbell-lunge": {
    name: {"en": "Barbell Lunge", "pt": "Afundo com barra"},
    en: ["Stand with the bar on your upper back and your feet hip-width apart.", "Take a long step forward and lower until your back knee almost touches the floor.", "Push with your front foot to return. Finish the set and change legs."],
    pt: ["Em pé, apoie a barra na parte alta das costas, pés na largura do quadril.", "Dê um passo longo à frente e desça até o joelho de trás quase tocar o chão.", "Empurre com o pé da frente para voltar. Termine a série e troque de perna."],
  },
  "barbell-shrug": {
    name: {"en": "Barbell Shrug", "pt": "Encolhimento com barra"},
    en: ["Stand tall and hold the bar in front of your thighs, arms straight.", "Lift your shoulders towards your ears as high as you can, without bending your elbows.", "Hold for a second and lower slowly."],
    pt: ["Em pé, segure a barra à frente das coxas, com os braços esticados.", "Suba os ombros em direção às orelhas o máximo que puder, sem dobrar os cotovelos.", "Segure um segundo e desça devagar."],
  },
  "barbell-squat": {
    name: {"en": "Barbell Squat", "pt": "Agachamento com barra"},
    en: ["Rest the bar on your upper back, below your neck. Feet shoulder-width apart, toes slightly out.", "Bend your hips and knees and go down with your back straight and chest up, until your thighs are about parallel to the floor.", "Push the floor away and stand up, keeping your knees in line with your feet."],
    pt: ["Apoie a barra na parte alta das costas, abaixo do pescoço. Pés na largura dos ombros, pontas um pouco para fora.", "Dobre quadril e joelhos e desça com as costas retas e o peito aberto, até as coxas ficarem quase paralelas ao chão.", "Empurre o chão e suba, com os joelhos na direção dos pés."],
  },
  "barbell-stiff-leg-deadlift": {
    name: {"en": "Stiff-Legged Barbell Deadlift", "pt": "Stiff com barra"},
    en: ["Stand holding the bar in front of your thighs, knees slightly bent.", "Push your hips back and lower the bar close to your legs, with your back straight.", "When you feel the back of your thighs stretch, bring your hips forward and stand up."],
    pt: ["Em pé, segure a barra à frente das coxas, com os joelhos levemente dobrados.", "Leve o quadril para trás e desça a barra perto das pernas, com as costas retas.", "Ao sentir alongar a parte de trás das coxas, leve o quadril para a frente e suba."],
  },
  "behind-the-back-barbell-shrug": {
    name: {"en": "Barbell Shrug Behind The Back", "pt": "Encolhimento com barra por trás"},
    en: ["Stand and hold the bar behind your body with your arms straight.", "Raise your shoulders towards your ears without bending your elbows.", "Hold for a moment and lower slowly."],
    pt: ["Em pé, segure a barra atrás do corpo com os braços esticados.", "Suba os ombros em direção às orelhas, sem dobrar os cotovelos.", "Segure um instante e desça devagar."],
  },
  "behind-the-neck-press": {
    name: {"en": "Standing Barbell Press Behind Neck", "pt": "Desenvolvimento por trás da nuca"},
    en: ["Stand with the bar behind your neck, hands wider than your shoulders.", "Push the bar up until your arms are straight.", "Lower slowly behind your head, only as far as your shoulders allow without pain."],
    pt: ["Em pé, com a barra atrás da nuca, mãos além da largura dos ombros.", "Empurre a barra para cima até esticar os braços.", "Desça devagar por trás da cabeça, só até onde os ombros permitirem sem dor."],
  },
  "bench-dips": {
    name: {"en": "Bench Dips", "pt": "Mergulho no banco"},
    en: ["Hold the edge of the bench behind you, legs stretched out in front and hips just off the bench.", "Bend your elbows and lower your body until they are at about 90 degrees.", "Push down with your hands until your arms are straight."],
    pt: ["Segure a borda do banco atrás de você, com as pernas esticadas à frente e o quadril fora do banco.", "Dobre os cotovelos e desça o corpo até uns 90 graus.", "Empurre com as mãos até esticar os braços."],
  },
  "bent-over-barbell-row": {
    name: {"en": "Bent Over Barbell Row", "pt": "Remada curvada com barra"},
    en: ["Hold the bar with your palms facing you, bend your knees slightly and lean forward with your back straight.", "Pull the bar to your stomach, keeping your elbows close, and squeeze your shoulder blades.", "Lower slowly until your arms are straight, without lifting your upper body."],
    pt: ["Segure a barra com as palmas voltadas para você, dobre um pouco os joelhos e incline o tronco com as costas retas.", "Puxe a barra até a barriga, cotovelos perto do corpo, juntando as escápulas.", "Desça devagar até esticar os braços, sem levantar o tronco."],
  },
  "bent-over-dumbbell-row": {
    name: {"en": "Bent Over Two-Dumbbell Row With Palms In", "pt": "Remada curvada com halteres"},
    en: ["Hold the dumbbells with your palms facing each other. Bend your knees a little and lean forward with your back straight.", "Pull the dumbbells to your sides, keeping your elbows close to your body.", "Squeeze your shoulder blades and lower slowly."],
    pt: ["Segure os halteres com as palmas viradas uma para a outra. Dobre um pouco os joelhos e incline o tronco, com as costas retas.", "Puxe os halteres até a lateral do corpo, com os cotovelos próximos ao tronco.", "Junte as escápulas e desça devagar."],
  },
  "bird-dog": {
    name: {"en": "Bird Dog", "pt": "Bird dog"},
    en: ["Start on your hands and knees, with your hands under your shoulders and your knees under your hips.", "Reach one arm forward and stretch the opposite leg back until both are level with your body.", "Pause without letting your hips tilt, return slowly, and repeat on the other side."],
    pt: ["Fique de quatro apoios, com as mãos embaixo dos ombros e os joelhos embaixo do quadril.", "Estenda um braço à frente e a perna oposta para trás, até ficarem na altura do corpo.", "Segure sem deixar o quadril girar, volte devagar e repita do outro lado."],
  },
  "bodyweight-squat": {
    name: {"en": "Bodyweight Squat", "pt": "Agachamento livre sem peso"},
    en: ["Stand with your feet shoulder-width apart.", "Sit back and down with your chest up, stretching your arms forward for balance.", "Push the floor away and stand up, keeping your knees in line with your feet."],
    pt: ["Em pé, pés na largura dos ombros.", "Desça levando o quadril para trás, com o peito aberto e os braços à frente para equilibrar.", "Empurre o chão e suba, com os joelhos na direção dos pés."],
  },
  "bodyweight-walking-lunge": {
    name: {"en": "Bodyweight Walking Lunge", "pt": "Afundo caminhando"},
    en: ["Stand with your feet hip-width apart and your hands on your hips.", "Take a long step forward and lower until your back knee almost touches the floor, upper body upright.", "Push with your front foot, stand up and step straight into the next lunge with the other leg."],
    pt: ["Em pé, pés na largura do quadril e mãos na cintura.", "Dê um passo longo à frente e desça até o joelho de trás quase tocar o chão, com o tronco ereto.", "Empurre com o pé da frente, suba e já emende o próximo passo com a outra perna."],
  },
  "box-squat": {
    name: {"en": "Box Squat", "pt": "Agachamento no caixote"},
    en: ["Stand in front of a box with the bar on your upper back.", "Push your hips back and lower with control until you sit on the box.", "Keep your trunk firm and push through your feet to stand up."],
    pt: ["Fique na frente de um caixote com a barra na parte alta das costas.", "Leve o quadril para trás e desça com controle até sentar no caixote.", "Mantenha o tronco firme e empurre o chão para ficar em pé."],
  },
  burpee: {
    name: {"en": "Burpees", "pt": "Burpee"},
    en: ["From standing, squat and put your hands on the floor in front of you.", "Jump your feet back into a push-up position and do a push-up.", "Jump your feet back to your hands and jump up."],
    pt: ["Em pé, agache e apoie as mãos no chão à sua frente.", "Leve os pés para trás com um salto, até a posição de flexão, e faça uma flexão.", "Traga os pés de volta para perto das mãos e salte para cima."],
  },
  butterfly: {
    name: {"en": "Butterfly", "pt": "Voador"},
    en: ["Sit with your back on the pad and hold the handles, arms open and elbows slightly bent.", "Bring the handles together in front of your chest in a wide arc.", "Open slowly until you feel your chest stretch."],
    pt: ["Sente com as costas no apoio e segure as alças, braços abertos e cotovelos levemente dobrados.", "Junte as alças na frente do peito em um arco amplo.", "Abra devagar até sentir o peito alongar."],
  },
  "cable-crossover": {
    name: {"en": "Cable Crossover", "pt": "Crossover na polia"},
    en: ["Set the pulleys high, hold a handle in each hand and take a step forward, leaning slightly.", "With your elbows slightly bent, bring your hands together in front of you in a wide arc.", "Return slowly until you feel your chest stretch."],
    pt: ["Deixe as polias no alto, segure um puxador em cada mão e dê um passo à frente, com o tronco levemente inclinado.", "Com os cotovelos um pouco dobrados, junte as mãos à frente do corpo em um arco amplo.", "Volte devagar até sentir o peito alongar."],
  },
  "cable-crunch": {
    name: {"en": "Cable Crunch", "pt": "Abdominal na polia"},
    en: ["Kneel facing the high pulley and hold the rope beside your head.", "Contract your abs and curl your trunk down, bringing your elbows towards your thighs.", "Rise slowly without letting the weight pull you."],
    pt: ["Ajoelhe de frente para a polia alta e segure a corda ao lado da cabeça.", "Contraia o abdômen e enrole o tronco para baixo, levando os cotovelos em direção às coxas.", "Suba devagar, sem deixar o peso puxar você."],
  },
  "cable-curl": {
    name: {"en": "Standing Biceps Cable Curl", "pt": "Rosca direta no cabo"},
    en: ["Stand facing the low pulley and hold the bar with your palms up, elbows by your sides.", "Bend your elbows and bring the bar to your shoulders without moving your upper arms.", "Lower slowly until your arms are straight."],
    pt: ["De frente para a polia baixa, segure a barra com as palmas para cima e cotovelos junto ao corpo.", "Dobre os cotovelos e leve a barra até os ombros, sem mover a parte de cima dos braços.", "Desça devagar até esticar os braços."],
  },
  "cable-glute-kickback": {
    name: {"en": "One-Legged Cable Kickback", "pt": "Coice de glúteo no cabo"},
    en: ["Attach the low pulley to your ankle, face the machine and hold it for support.", "Move your leg back with the knee almost straight, without arching your back.", "Return slowly. Finish the set and change legs."],
    pt: ["Prenda a polia baixa no tornozelo, fique de frente para o aparelho e segure nele.", "Leve a perna para trás com o joelho quase esticado, sem arquear as costas.", "Volte devagar. Termine a série e troque de perna."],
  },
  "cable-hammer-curl": {
    name: {"en": "Cable Hammer Curls - Rope Attachment", "pt": "Rosca martelo na corda"},
    en: ["Stand facing the low pulley and hold the rope with your palms facing each other.", "Bend your elbows and bring the rope to your shoulders, elbows by your sides.", "Lower slowly until your arms are straight."],
    pt: ["De frente para a polia baixa, segure a corda com as palmas uma para a outra.", "Dobre os cotovelos e leve a corda até os ombros, com os cotovelos junto ao corpo.", "Desça devagar até esticar os braços."],
  },
  "cable-pull-through": {
    name: {"en": "Pull Through", "pt": "Pull through no cabo"},
    en: ["Stand with your back to the low pulley, the rope between your legs, and push your hips back.", "Push your hips forward and stand up, squeezing your glutes, with your arms straight.", "Push your hips back again with your back straight."],
    pt: ["De costas para a polia baixa, com a corda entre as pernas, leve o quadril para trás.", "Empurre o quadril para a frente e fique em pé, contraindo os glúteos, com os braços esticados.", "Leve o quadril para trás de novo, com as costas retas."],
  },
  "cable-rear-delt-fly": {
    name: {"en": "Cable Rear Delt Fly", "pt": "Crucifixo inverso no cabo"},
    en: ["Stand between the pulleys and cross the cables, left hand on the right cable and right hand on the left.", "Open your arms out to the sides at shoulder height, elbows slightly bent.", "Return slowly until your hands cross in front of you."],
    pt: ["Fique entre as polias e cruze os cabos: mão esquerda no cabo direito e mão direita no esquerdo.", "Abra os braços para os lados na altura dos ombros, cotovelos levemente dobrados.", "Volte devagar até as mãos cruzarem à sua frente."],
  },
  "cable-shrug": {
    name: {"en": "Cable Shrugs", "pt": "Encolhimento no cabo"},
    en: ["Stand facing the low pulley and hold the bar with your arms straight.", "Raise your shoulders towards your ears without bending your elbows.", "Hold for a moment and lower slowly."],
    pt: ["De frente para a polia baixa, segure a barra com os braços esticados.", "Suba os ombros em direção às orelhas, sem dobrar os cotovelos.", "Segure um instante e desça devagar."],
  },
  "cable-upright-row": {
    name: {"en": "Upright Cable Row", "pt": "Remada alta no cabo"},
    en: ["Stand facing the low pulley and hold the bar in front of your thighs, palms facing you.", "Pull the bar up close to your body to chest height, leading with your elbows.", "Lower slowly until your arms are straight."],
    pt: ["De frente para a polia baixa, segure a barra na frente das coxas, palmas para você.", "Puxe a barra rente ao corpo até a altura do peito, subindo os cotovelos.", "Desça devagar até esticar os braços."],
  },
  "cable-wood-chop": {
    name: {"en": "Standing Cable Wood Chop", "pt": "Lenhador no cabo"},
    en: ["Set the pulley high and stand side-on to it. Hold the handle with both hands, arms almost straight.", "Pull the handle down across your body to the opposite knee, turning your torso and hips.", "Return slowly with control. Finish the set and change sides."],
    pt: ["Deixe a polia no alto e fique de lado para ela. Segure o puxador com as duas mãos, braços quase esticados.", "Puxe em diagonal até o joelho oposto, girando o tronco e o quadril.", "Volte devagar, com controle. Termine a série e troque de lado."],
  },
  "captains-chair-knee-raise": {
    name: {"en": "Knee/Hip Raise On Parallel Bars", "pt": "Elevação de joelhos na cadeira romana"},
    en: ["Rest your forearms on the pads and your back on the support, legs hanging.", "Raise your knees until your thighs are level with your hips or higher.", "Lower slowly without swinging."],
    pt: ["Apoie os antebraços nas almofadas e as costas no encosto, pernas soltas.", "Suba os joelhos até as coxas ficarem na altura do quadril ou acima.", "Desça devagar, sem balançar."],
  },
  "chest-supported-dumbbell-row": {
    name: {"en": "Dumbbell Incline Row", "pt": "Remada com peito apoiado"},
    en: ["Lie with your chest on an incline bench, arms hanging with a dumbbell in each hand.", "Pull the dumbbells to the sides of your trunk, bringing your elbows back.", "Lower slowly until your arms are straight."],
    pt: ["Apoie o peito no banco inclinado, braços soltos com um halter em cada mão.", "Puxe os halteres até os lados do tronco, levando os cotovelos para trás.", "Desça devagar até esticar os braços."],
  },
  "chest-supported-rear-delt-raise": {
    name: {"en": "Dumbbell Lying Rear Lateral Raise", "pt": "Elevação posterior com peito apoiado"},
    en: ["Lie with your chest on an incline bench, arms hanging and elbows slightly bent.", "Raise your arms out to the sides to shoulder height.", "Lower slowly to the start."],
    pt: ["Apoie o peito no banco inclinado, braços soltos e cotovelos levemente dobrados.", "Abra os braços para os lados até a altura dos ombros.", "Desça devagar até o início."],
  },
  "chin-up": {
    name: {"en": "Chin-Up", "pt": "Barra fixa supinada"},
    en: ["Hang from the bar with your palms facing you, hands about shoulder-width apart.", "Pull yourself up until your chin passes the bar, elbows close to your body.", "Lower slowly until your arms are straight."],
    pt: ["Pendure-se na barra com as palmas viradas para você, mãos na largura dos ombros.", "Puxe o corpo até o queixo passar da barra, com os cotovelos próximos ao tronco.", "Desça devagar até esticar os braços."],
  },
  "close-grip-barbell-curl": {
    name: {"en": "Close-Grip Standing Barbell Curl", "pt": "Rosca direta com pegada fechada"},
    en: ["Stand and hold the bar with your hands close together, palms facing forward.", "Bend your elbows and lift the bar to your shoulders without moving your upper arms.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure a barra com as mãos próximas e as palmas para a frente.", "Dobre os cotovelos e suba a barra até os ombros, sem mover a parte de cima dos braços.", "Desça devagar até esticar os braços."],
  },
  "close-grip-bench-press": {
    name: {"en": "Close-Grip Barbell Bench Press", "pt": "Supino fechado com barra"},
    en: ["Lie on the bench and hold the bar at shoulder width, arms straight over your chest.", "Lower it to the middle of your chest, keeping your elbows close to your body.", "Push up until your arms are straight."],
    pt: ["Deite no banco e segure a barra na largura dos ombros, braços esticados acima do peito.", "Desça até o meio do peito, com os cotovelos próximos ao corpo.", "Empurre até esticar os braços."],
  },
  "close-grip-ez-bar-curl": {
    name: {"en": "Close-Grip EZ Bar Curl", "pt": "Rosca fechada com barra W"},
    en: ["Stand and hold the EZ bar by the inner grips, palms up.", "Bend your elbows and lift the bar to your shoulders without moving your upper arms.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure a barra W pela parte interna, palmas para cima.", "Dobre os cotovelos e suba a barra até os ombros, sem mover a parte de cima dos braços.", "Desça devagar até esticar os braços."],
  },
  "concentration-curl": {
    name: {"en": "Concentration Curls", "pt": "Rosca concentrada"},
    en: ["Sit on a bench with your legs apart and rest your upper arm on the inside of your thigh, dumbbell in hand.", "Bend your elbow and lift the dumbbell towards your shoulder.", "Lower slowly until your arm is straight. Finish the set and change arms."],
    pt: ["Sente no banco com as pernas afastadas e apoie o braço na parte de dentro da coxa, com o halter na mão.", "Dobre o cotovelo e suba o halter em direção ao ombro.", "Desça devagar até esticar o braço. Termine a série e troque de braço."],
  },
  "copenhagen-plank": {
    name: {"en": "Copenhagen Side Plank", "pt": "Prancha lateral com adução do quadril"},
    en: ["Lie on your side with your forearm on the floor and your top foot resting on a bench.", "Lift your hips until your body is straight, supported by your forearm and your top leg.", "Lift your bottom leg towards the bench and hold, keeping your body in a straight line. Change sides."],
    pt: ["Deite de lado, com o antebraço no chão e o pé de cima apoiado em um banco.", "Suba o quadril até o corpo ficar reto, apoiado no antebraço e na perna de cima.", "Suba a perna de baixo em direção ao banco e segure, com o corpo alinhado. Troque de lado."],
  },
  "cross-body-hammer-curl": {
    name: {"en": "Cross Body Hammer Curl", "pt": "Rosca martelo cruzada"},
    en: ["Stand with a dumbbell in each hand, palms facing your body.", "Lift one dumbbell across your body towards the opposite shoulder.", "Lower slowly and repeat with the other arm."],
    pt: ["Em pé, segure um halter em cada mão, palmas voltadas para o corpo.", "Suba um halter cruzando na frente do corpo, em direção ao ombro oposto.", "Desça devagar e repita com o outro braço."],
  },
  "crunches": {
    name: {"en": "Crunches", "pt": "Abdominal curto"},
    en: ["Lie on your back with your knees bent, feet on the floor and hands lightly beside your head.", "Breathe out and lift your shoulders off the floor, without pulling your neck.", "Lower slowly."],
    pt: ["Deite de costas, joelhos dobrados, pés no chão e mãos de leve ao lado da cabeça.", "Solte o ar e tire os ombros do chão, sem puxar o pescoço.", "Desça devagar."],
  },
  "dead-bug": {
    name: {"en": "Dead Bug", "pt": "Inseto morto"},
    en: ["Lie on your back with your arms pointing up and your hips and knees at 90 degrees.", "Press your lower back into the floor and slowly stretch one arm back and the opposite leg forward.", "Return and change sides, always keeping your lower back down."],
    pt: ["Deite de costas, braços para cima, quadril e joelhos a 90 graus.", "Com a lombar colada no chão, estique devagar um braço para trás e a perna oposta para a frente.", "Volte e troque de lado, sem tirar a lombar do chão."],
  },
  "decline-barbell-bench-press": {
    name: {"en": "Decline Barbell Bench Press", "pt": "Supino declinado com barra"},
    en: ["Lie on the decline bench with your feet locked and hold the bar a little wider than your shoulders.", "Lower the bar with control to your lower chest.", "Push it back up until your arms are straight."],
    pt: ["Deite no banco declinado com os pés presos e segure a barra um pouco além da largura dos ombros.", "Desça a barra com controle até a parte baixa do peito.", "Empurre de volta até esticar os braços."],
  },
  "decline-crunch": {
    name: {"en": "Decline Crunch", "pt": "Abdominal declinado"},
    en: ["Lie on the decline bench with your feet locked and your hands beside your head.", "Contract your abs and lift your shoulders off the bench, without pulling your neck.", "Lower slowly to the start."],
    pt: ["Deite no banco declinado com os pés presos e as mãos ao lado da cabeça.", "Contraia o abdômen e tire os ombros do banco, sem puxar o pescoço.", "Desça devagar até o início."],
  },
  dips: {
    name: {"en": "Dips - Triceps Version", "pt": "Mergulho nas paralelas"},
    en: ["Support yourself on the parallel bars with your arms straight.", "Bend your elbows and lower your body until your upper arms are about level with the floor.", "Push back up until your arms are straight."],
    pt: ["Apoie-se nas barras paralelas com os braços esticados.", "Dobre os cotovelos e desça o corpo até os braços ficarem quase paralelos ao chão.", "Empurre de volta até esticar os braços."],
  },
  "drag-curl": {
    name: {"en": "Drag Curl", "pt": "Rosca drag"},
    en: ["Stand and hold the bar against your thighs, palms facing forward.", "Slide the bar up close to your body, moving your elbows back.", "Lower it slowly along the same path."],
    pt: ["Em pé, segure a barra encostada nas coxas, palmas para a frente.", "Suba a barra rente ao corpo, levando os cotovelos para trás.", "Desça devagar pelo mesmo caminho."],
  },
  "dumbbell-bench-press": {
    name: {"en": "Dumbbell Bench Press", "pt": "Supino reto com halteres"},
    en: ["Lie on the bench with a dumbbell in each hand above your chest, feet flat on the floor.", "Lower with control until your elbows are about level with the bench.", "Push the dumbbells back up until your arms are straight."],
    pt: ["Deite no banco com um halter em cada mão acima do peito e os pés firmes no chão.", "Desça com controle até os cotovelos ficarem mais ou menos na altura do banco.", "Empurre os halteres para cima até esticar os braços."],
  },
  "dumbbell-bench-press-neutral-grip": {
    name: {"en": "Dumbbell Bench Press with Neutral Grip", "pt": "Supino com halteres e pegada neutra"},
    en: ["Lie on the bench with the dumbbells over your chest, arms straight and palms facing each other.", "Lower the dumbbells to the sides of your chest, elbows close to your body.", "Push them back up until your arms are straight."],
    pt: ["Deite no banco com os halteres acima do peito, braços esticados e palmas uma para a outra.", "Desça os halteres até os lados do peito, com os cotovelos perto do corpo.", "Empurre de volta até esticar os braços."],
  },
  "dumbbell-calf-raise": {
    name: {"en": "Standing Dumbbell Calf Raise", "pt": "Panturrilha em pé com halteres"},
    en: ["Hold the dumbbells by your sides and place the balls of your feet on a step, heels hanging off.", "Rise onto your toes as high as you can and hold for a second.", "Lower your heels slowly until you feel a stretch."],
    pt: ["Segure os halteres ao lado do corpo e apoie a parte da frente dos pés em um degrau, com os calcanhares para fora.", "Suba na ponta dos pés o máximo que puder e segure um segundo.", "Desça os calcanhares devagar até sentir alongar."],
  },
  "dumbbell-curl": {
    name: {"en": "Dumbbell Bicep Curl", "pt": "Rosca direta com halteres"},
    en: ["Stand tall with a dumbbell in each hand, palms facing forward and elbows by your sides.", "Bend your elbows and lift the dumbbells to shoulder height without moving your upper arms.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, um halter em cada mão, palmas para a frente e cotovelos junto ao corpo.", "Dobre os cotovelos e suba os halteres até a altura dos ombros, sem mover a parte de cima dos braços.", "Desça devagar até esticar os braços."],
  },
  "dumbbell-floor-press": {
    name: {"en": "Dumbbell Floor Press", "pt": "Supino no chão com halteres"},
    en: ["Lie on the floor with your knees bent and the dumbbells over your chest, arms straight.", "Lower the dumbbells until your upper arms touch the floor.", "Pause for a moment and push back up."],
    pt: ["Deite no chão com os joelhos dobrados e os halteres acima do peito, braços esticados.", "Desça os halteres até os braços encostarem no chão.", "Pare um instante e empurre de volta."],
  },
  "dumbbell-flyes": {
    name: {"en": "Dumbbell Flyes", "pt": "Crucifixo com halteres"},
    en: ["Lie on the bench with the dumbbells over your chest, palms facing each other and elbows slightly bent.", "Open your arms in a wide arc until you feel your chest stretch.", "Bring the dumbbells together again along the same path."],
    pt: ["Deite no banco com os halteres acima do peito, palmas viradas uma para a outra e cotovelos levemente dobrados.", "Abra os braços em um arco amplo até sentir o peito alongar.", "Junte os halteres de novo pelo mesmo caminho."],
  },
  "dumbbell-lunge": {
    name: {"en": "Dumbbell Lunges", "pt": "Afundo com halteres"},
    en: ["Stand tall with a dumbbell in each hand.", "Take a long step forward and lower straight down until your back knee almost touches the floor.", "Push with your front foot to return. Finish the set and change legs."],
    pt: ["Em pé, um halter em cada mão.", "Dê um passo longo à frente e desça reto até o joelho de trás quase tocar o chão.", "Empurre com o pé da frente para voltar. Termine a série e troque de perna."],
  },
  "dumbbell-pullover": {
    name: {"en": "Straight-Arm Dumbbell Pullover", "pt": "Pullover com halter"},
    en: ["Lie on the bench and hold one dumbbell with both hands over your chest, arms almost straight.", "Lower the dumbbell in an arc behind your head until you feel a stretch.", "Bring it back over your chest along the same path."],
    pt: ["Deite no banco e segure um halter com as duas mãos acima do peito, braços quase esticados.", "Desça o halter em arco para trás da cabeça até sentir alongar.", "Volte pelo mesmo caminho até acima do peito."],
  },
  "dumbbell-rear-lunge": {
    name: {"en": "Dumbbell Rear Lunge", "pt": "Afundo reverso com halteres"},
    en: ["Stand with a dumbbell in each hand, arms by your sides.", "Take a long step back and lower until your back knee almost touches the floor.", "Push with your front foot to return. Finish the set and change legs."],
    pt: ["Em pé, segure um halter em cada mão, braços ao lado do corpo.", "Dê um passo longo para trás e desça até o joelho de trás quase tocar o chão.", "Empurre com o pé da frente para voltar. Termine a série e troque de perna."],
  },
  "dumbbell-renegade-row": {
    name: {"en": "Dumbbell Renegade Row", "pt": "Remada renegada com halteres"},
    en: ["Get into a push-up position with each hand on a dumbbell and your feet apart.", "Pull one dumbbell to your waist without turning your hips.", "Lower it with control and repeat with the other arm."],
    pt: ["Fique na posição de flexão, com cada mão em um halter e os pés afastados.", "Puxe um halter até a cintura sem girar o quadril.", "Desça com controle e repita com o outro braço."],
  },
  "dumbbell-reverse-curl": {
    name: {"en": "Standing Dumbbell Reverse Curl", "pt": "Rosca inversa com halteres"},
    en: ["Stand with a dumbbell in each hand in front of your thighs, palms facing down.", "Bend your elbows and lift the dumbbells to your shoulders, keeping your wrists straight.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure os halteres na frente das coxas, palmas para baixo.", "Dobre os cotovelos e suba os halteres até os ombros, com os punhos retos.", "Desça devagar até esticar os braços."],
  },
  "dumbbell-scaption": {
    name: {"en": "Dumbbell Scaption", "pt": "Elevação no plano da escápula com halteres"},
    en: ["Stand with a dumbbell in each hand, arms by your sides and thumbs pointing forward.", "Raise your arms to shoulder height, slightly in front of your body, thumbs up.", "Lower slowly to the start."],
    pt: ["Em pé, segure um halter em cada mão, braços ao lado do corpo e polegares para a frente.", "Suba os braços até a altura dos ombros, um pouco à frente do corpo, polegares para cima.", "Desça devagar até o início."],
  },
  "dumbbell-shoulder-press": {
    name: {"en": "Dumbbell Shoulder Press", "pt": "Desenvolvimento com halteres"},
    en: ["Sit with your back supported and hold the dumbbells at shoulder height, palms facing forward.", "Push them up until your arms are straight, without arching your lower back.", "Lower slowly to shoulder height."],
    pt: ["Sente com as costas apoiadas e segure os halteres na altura dos ombros, palmas para a frente.", "Empurre para cima até esticar os braços, sem arquear a lombar.", "Desça devagar até a altura dos ombros."],
  },
  "dumbbell-shrug": {
    name: {"en": "Dumbbell Shrug", "pt": "Encolhimento com halteres"},
    en: ["Stand tall with a dumbbell in each hand, arms straight by your sides.", "Lift your shoulders towards your ears as high as you can, without bending your elbows.", "Hold for a second and lower slowly."],
    pt: ["Em pé, um halter em cada mão, braços esticados ao lado do corpo.", "Suba os ombros em direção às orelhas o máximo que puder, sem dobrar os cotovelos.", "Segure um segundo e desça devagar."],
  },
  "dumbbell-side-bend": {
    name: {"en": "Dumbbell Side Bend", "pt": "Flexão lateral com halter"},
    en: ["Stand tall with a dumbbell in one hand and the other hand on your waist.", "Lean slowly towards the dumbbell, bending only at the waist.", "Come back up and lean a little to the other side. Finish the set and change hands."],
    pt: ["Em pé, segure um halter em uma mão e apoie a outra na cintura.", "Incline o tronco devagar para o lado do halter, dobrando só a cintura.", "Suba e incline um pouco para o outro lado. Termine a série e troque de mão."],
  },
  "dumbbell-squat": {
    name: {"en": "Dumbbell Squat", "pt": "Agachamento com halteres"},
    en: ["Stand with a dumbbell in each hand by your sides, feet shoulder-width apart.", "Bend your hips and knees and go down with your back straight and chest up.", "Push the floor away and stand up."],
    pt: ["Em pé, um halter em cada mão ao lado do corpo, pés na largura dos ombros.", "Dobre quadril e joelhos e desça com as costas retas e o peito aberto.", "Empurre o chão e suba."],
  },
  "dumbbell-step-up": {
    name: {"en": "Dumbbell Step Ups", "pt": "Subida no banco com halteres"},
    en: ["Hold a dumbbell in each hand and place one foot fully on the bench.", "Push with that leg until you are standing on the bench.", "Step down with control. Finish the set and change legs."],
    pt: ["Segure um halter em cada mão e apoie um pé inteiro no banco.", "Empurre com essa perna até ficar em pé sobre o banco.", "Desça com controle. Termine a série e troque de perna."],
  },
  "dumbbell-upright-row": {
    name: {"en": "Standing Dumbbell Upright Row", "pt": "Remada alta com halteres"},
    en: ["Stand with the dumbbells in front of your thighs, palms facing you.", "Lift them close to your body to chest height, leading with your elbows.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure os halteres na frente das coxas, palmas para você.", "Suba-os perto do corpo até a altura do peito, puxando com os cotovelos.", "Desça devagar até esticar os braços."],
  },
  "ez-bar-curl": {
    name: {"en": "EZ-Bar Curl", "pt": "Rosca direta com barra W"},
    en: ["Stand tall and hold the EZ bar by its angled grips, palms facing forward and elbows by your sides.", "Bend your elbows and lift the bar to shoulder height without moving your upper arms.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure a barra W pelas partes inclinadas, palmas para a frente e cotovelos junto ao corpo.", "Dobre os cotovelos e suba a barra até a altura dos ombros, sem mover a parte de cima dos braços.", "Desça devagar até esticar os braços."],
  },
  "ez-bar-skullcrusher": {
    name: {"en": "EZ-Bar Skullcrusher", "pt": "Tríceps testa com barra W"},
    en: ["Lie on the bench and hold the EZ bar above your chest with your arms straight.", "Keep your upper arms still and bend your elbows, lowering the bar towards your forehead.", "Straighten your arms to return to the start."],
    pt: ["Deite no banco e segure a barra W acima do peito, com os braços esticados.", "Sem mover a parte de cima dos braços, dobre os cotovelos e desça a barra em direção à testa.", "Estique os braços para voltar ao início."],
  },
  "face-pull": {
    name: {"en": "Face Pull", "pt": "Face pull"},
    en: ["Set the pulley at face height or a little above and hold the rope with both hands.", "Pull towards your face, opening your hands and keeping your elbows high.", "Squeeze your shoulder blades and return slowly."],
    pt: ["Deixe a polia na altura do rosto ou um pouco acima e segure a corda com as duas mãos.", "Puxe em direção ao rosto, abrindo as mãos e mantendo os cotovelos altos.", "Junte as escápulas e volte devagar."],
  },
  "flat-bench-leg-raise": {
    name: {"en": "Flat Bench Lying Leg Raise", "pt": "Elevação de pernas no banco reto"},
    en: ["Lie on the bench with your legs straight beyond the end, holding the bench.", "Raise your legs until they point to the ceiling.", "Lower slowly without arching your lower back."],
    pt: ["Deite no banco com as pernas esticadas para fora dele, segurando no banco.", "Suba as pernas até apontarem para o teto.", "Desça devagar, sem arquear a lombar."],
  },
  "floor-glute-ham-raise": {
    name: {"en": "Floor Glute-Ham Raise", "pt": "Flexão nórdica no chão"},
    en: ["Kneel on a mat with your ankles held down and your body straight from knees to head.", "Lower your body forward as slowly as you can, using the backs of your thighs.", "Pull yourself back up, helping with your hands on the floor if you need to."],
    pt: ["Ajoelhe em um colchonete com os tornozelos presos e o corpo reto dos joelhos à cabeça.", "Desça o corpo para a frente o mais devagar que puder, freando com a parte de trás das coxas.", "Volte para cima, ajudando com as mãos no chão se precisar."],
  },
  "front-barbell-squat": {
    name: {"en": "Front Barbell Squat", "pt": "Agachamento frontal com barra"},
    en: ["Rest the bar on the front of your shoulders, arms crossed over it and elbows high.", "Lower your hips until your thighs are about level with the floor, keeping your chest up.", "Push through your feet and stand up."],
    pt: ["Apoie a barra na frente dos ombros, braços cruzados sobre ela e cotovelos altos.", "Desça o quadril até as coxas ficarem quase paralelas ao chão, com o peito aberto.", "Empurre o chão e fique em pé."],
  },
  "front-dumbbell-raise": {
    name: {"en": "Front Two-Dumbbell Raise", "pt": "Elevação frontal com halteres"},
    en: ["Stand tall with the dumbbells in front of your thighs, palms facing your legs.", "Lift both arms forward to shoulder height, elbows slightly bent and without swinging.", "Lower slowly."],
    pt: ["Em pé, segure os halteres à frente das coxas, palmas viradas para as pernas.", "Suba os dois braços à frente até a altura dos ombros, cotovelos levemente dobrados e sem balançar.", "Desça devagar."],
  },
  "front-plate-raise": {
    name: {"en": "Front Plate Raise", "pt": "Elevação frontal com anilha"},
    en: ["Stand and hold a plate by the sides in front of your thighs.", "Raise it in front of you to shoulder height, elbows slightly bent.", "Lower slowly without swinging your body."],
    pt: ["Em pé, segure uma anilha pelos lados na frente das coxas.", "Suba-a à sua frente até a altura dos ombros, cotovelos levemente dobrados.", "Desça devagar, sem balançar o corpo."],
  },
  "glute-bridge": {
    name: {"en": "Butt Lift (Bridge)", "pt": "Ponte de glúteos"},
    en: ["Lie on your back with your knees bent, feet on the floor and arms by your sides.", "Push through your heels and lift your hips until your body is in line from shoulders to knees.", "Squeeze your glutes for a moment and lower slowly."],
    pt: ["Deite de costas, joelhos dobrados, pés no chão e braços ao lado do corpo.", "Empurre com os calcanhares e suba o quadril até alinhar ombros, quadril e joelhos.", "Contraia os glúteos por um instante e desça devagar."],
  },
  "glute-kickback": {
    name: {"en": "Glute Kickback", "pt": "Coice de glúteo no solo"},
    en: ["Get on your hands and knees, hands under your shoulders and knees under your hips.", "Raise one leg back with the knee bent until your thigh is in line with your trunk.", "Lower slowly. Finish the set and change legs."],
    pt: ["Fique de quatro apoios, mãos embaixo dos ombros e joelhos embaixo do quadril.", "Suba uma perna para trás com o joelho dobrado até a coxa alinhar com o tronco.", "Desça devagar. Termine a série e troque de perna."],
  },
  "goblet-squat": {
    name: {"en": "Goblet Squat", "pt": "Agachamento goblet"},
    en: ["Hold the weight against your chest with both hands, feet shoulder-width apart.", "Squat down between your knees, with your back straight and chest up.", "Push the floor away and stand up."],
    pt: ["Segure o peso junto ao peito com as duas mãos, pés na largura dos ombros.", "Agache entre os joelhos, com as costas retas e o peito aberto.", "Empurre o chão e suba."],
  },
  "good-morning": {
    name: {"en": "Stiff Leg Barbell Good Morning", "pt": "Bom dia com barra"},
    en: ["Rest the bar on your upper back, below your neck, knees slightly bent.", "Push your hips back and lean forward with your back straight, until you feel the back of your thighs stretch.", "Bring your hips forward and stand up."],
    pt: ["Apoie a barra na parte alta das costas, abaixo do pescoço, com os joelhos levemente dobrados.", "Leve o quadril para trás e incline o tronco com as costas retas, até sentir alongar a parte de trás das coxas.", "Leve o quadril para a frente e suba."],
  },
  "hack-squat": {
    name: {"en": "Hack Squat", "pt": "Agachamento hack"},
    en: ["Rest your back on the pad, shoulders under the supports and feet on the platform.", "Unlock and bend your knees until your thighs are about level with the platform.", "Push through your feet to go up, without locking your knees."],
    pt: ["Encoste as costas no apoio, ombros sob os suportes e pés na plataforma.", "Destrave e dobre os joelhos até as coxas ficarem quase paralelas à plataforma.", "Empurre com os pés para subir, sem travar os joelhos."],
  },
  "hammer-curl": {
    name: {"en": "Hammer Curls", "pt": "Rosca martelo"},
    en: ["Stand with a dumbbell in each hand, palms facing your body and elbows by your sides.", "Bend your elbows and lift the dumbbells to shoulder height without turning your wrists.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure um halter em cada mão, palmas voltadas para o corpo e cotovelos junto ao tronco.", "Dobre os cotovelos e suba os halteres até a altura dos ombros, sem girar os punhos.", "Desça devagar até esticar os braços."],
  },
  "hammer-grip-incline-dumbbell-press": {
    name: {"en": "Hammer Grip Incline DB Bench Press", "pt": "Supino inclinado com pegada neutra"},
    en: ["Lie back on an incline bench with the dumbbells over your chest, palms facing each other.", "Lower the dumbbells to the sides of your chest.", "Push them back up until your arms are straight."],
    pt: ["Encoste no banco inclinado com os halteres acima do peito, palmas uma para a outra.", "Desça os halteres até os lados do peito.", "Empurre de volta até esticar os braços."],
  },
  "handstand-push-up": {
    name: {"en": "Handstand Push-Ups", "pt": "Flexão em parada de mão"},
    en: ["Do a handstand with your feet against the wall, hands a little wider than your shoulders.", "Bend your elbows and lower slowly until your head almost touches the floor.", "Push back up until your arms are straight."],
    pt: ["Faça uma parada de mão com os pés na parede, mãos um pouco além da largura dos ombros.", "Dobre os cotovelos e desça devagar até a cabeça quase tocar o chão.", "Empurre de volta até esticar os braços."],
  },
  "hanging-leg-raise": {
    name: {"en": "Hanging Leg Raise", "pt": "Elevação de pernas na barra"},
    en: ["Hang from the bar with your arms straight and your legs together.", "Lift your legs in front of you until your thighs are at least level with your hips, without swinging.", "Lower slowly to the start."],
    pt: ["Pendure-se na barra com os braços esticados e as pernas juntas.", "Suba as pernas à frente até as coxas chegarem pelo menos à altura do quadril, sem balançar.", "Desça devagar até o início."],
  },
  hyperextension: {
    name: {"en": "Hyperextensions (Back Extensions)", "pt": "Hiperextensão lombar"},
    en: ["Lock your feet, rest your thighs on the pad and cross your arms over your chest.", "Bend at the hips and lower your trunk with your back straight.", "Come up until your body is in a straight line, without arching your back."],
    pt: ["Prenda os pés, apoie as coxas na almofada e cruze os braços sobre o peito.", "Dobre o quadril e desça o tronco com as costas retas.", "Suba até o corpo ficar em linha reta, sem arquear as costas."],
  },
  "incline-barbell-bench-press": {
    name: {"en": "Barbell Incline Bench Press - Medium Grip", "pt": "Supino inclinado com barra"},
    en: ["Lie on the incline bench and hold the bar a little wider than your shoulders, arms straight.", "Lower the bar with control to the top of your chest.", "Push it back up until your arms are straight."],
    pt: ["Deite no banco inclinado e segure a barra um pouco além da largura dos ombros, braços esticados.", "Desça a barra com controle até o alto do peito.", "Empurre de volta até esticar os braços."],
  },
  "incline-dumbbell-curl": {
    name: {"en": "Incline Dumbbell Curl", "pt": "Rosca inclinada com halteres"},
    en: ["Sit back on the incline bench with your arms hanging down, palms facing forward.", "Bend your elbows and lift the dumbbells without moving your upper arms.", "Lower slowly until your arms are straight."],
    pt: ["Sente encostado no banco inclinado, braços soltos para baixo e palmas para a frente.", "Dobre os cotovelos e suba os halteres sem mover a parte de cima dos braços.", "Desça devagar até esticar os braços."],
  },
  "incline-dumbbell-flyes": {
    name: {"en": "Incline Dumbbell Flyes", "pt": "Crucifixo inclinado com halteres"},
    en: ["Lie on the incline bench with the dumbbells over your chest, palms facing each other and elbows slightly bent.", "Open your arms in a wide arc until you feel your chest stretch.", "Bring the dumbbells together again along the same path."],
    pt: ["Deite no banco inclinado com os halteres acima do peito, palmas viradas uma para a outra e cotovelos levemente dobrados.", "Abra os braços em um arco amplo até sentir o peito alongar.", "Junte os halteres de novo pelo mesmo caminho."],
  },
  "incline-dumbbell-press": {
    name: {"en": "Incline Dumbbell Press", "pt": "Supino inclinado com halteres"},
    en: ["Lie back on an incline bench with a dumbbell in each hand at shoulder height, feet flat on the floor.", "Push the dumbbells up until your arms are straight above your chest.", "Lower slowly to the start."],
    pt: ["Deite no banco inclinado com um halter em cada mão na altura dos ombros e os pés firmes no chão.", "Empurre os halteres para cima até esticar os braços acima do peito.", "Desça devagar até o início."],
  },
  "incline-hammer-curls": {
    name: {"en": "Incline Hammer Curls", "pt": "Rosca martelo inclinada"},
    en: ["Lie back on an incline bench with a dumbbell in each hand, arms hanging and palms facing each other.", "Bend your elbows and lift the dumbbells to your shoulders without turning your hands.", "Lower slowly until your arms are straight."],
    pt: ["Encoste no banco inclinado com um halter em cada mão, braços soltos e palmas uma para a outra.", "Dobre os cotovelos e suba os halteres até os ombros, sem girar as mãos.", "Desça devagar até esticar os braços."],
  },
  "incline-push-up": {
    name: {"en": "Incline Push-Up", "pt": "Flexão de braço inclinada"},
    en: ["Put your hands on the edge of a bench and step back until your body is straight.", "Bend your elbows and lower your chest to the bench.", "Push back up until your arms are straight."],
    pt: ["Apoie as mãos na borda de um banco e afaste os pés até o corpo ficar reto.", "Dobre os cotovelos e desça o peito até o banco.", "Empurre de volta até esticar os braços."],
  },
  "incline-treadmill-walk": {
    name: {"en": "Incline Treadmill Walk", "pt": "Caminhada na esteira inclinada"},
    en: ["Set the treadmill to an incline and a pace you can keep without holding the rails.", "Walk tall, with your chest up and your arms swinging naturally.", "Lower the incline and slow down gradually before you stop."],
    pt: ["Ajuste a inclinação e um ritmo que você consiga manter sem segurar nas barras.", "Caminhe com o tronco ereto, o peito aberto e os braços soltos.", "Baixe a inclinação e reduza o ritmo aos poucos antes de parar."],
  },
  "inverted-row": {
    name: {"en": "Inverted Row", "pt": "Remada invertida"},
    en: ["Hang under a low bar with your arms straight, heels on the floor and body in line.", "Pull your chest to the bar, bringing your elbows back.", "Lower slowly until your arms are straight."],
    pt: ["Pendure-se embaixo de uma barra baixa, braços esticados, calcanhares no chão e corpo alinhado.", "Puxe o peito até a barra, levando os cotovelos para trás.", "Desça devagar até esticar os braços."],
  },
  "jackknife-sit-up": {
    name: {"en": "Jackknife Sit-Up", "pt": "Abdominal canivete"},
    en: ["Lie on your back with your arms stretched behind your head and your legs straight.", "Raise your trunk and legs together and reach for your feet.", "Lower slowly until your body is stretched out again."],
    pt: ["Deite de costas com os braços esticados atrás da cabeça e as pernas retas.", "Suba tronco e pernas ao mesmo tempo e leve as mãos em direção aos pés.", "Desça devagar até o corpo ficar esticado de novo."],
  },
  "kettlebell-swing": {
    name: {"en": "One-Arm Kettlebell Swings", "pt": "Balanço unilateral com kettlebell"},
    en: ["Hold the kettlebell with one hand, push your hips back and swing it between your legs.", "Push your hips forward with force and let the kettlebell rise to chest height.", "Let it swing back between your legs. Finish the set and change hands."],
    pt: ["Segure o kettlebell com uma mão, leve o quadril para trás e balance-o entre as pernas.", "Empurre o quadril para a frente com força e deixe o kettlebell subir até a altura do peito.", "Deixe-o voltar entre as pernas. Termine a série e troque de mão."],
  },
  "landmine-press": {
    name: {"en": "Landmine Linear Jammer", "pt": "Desenvolvimento landmine"},
    en: ["Stand facing the anchored bar, one foot forward, and hold its end with both hands at your chest.", "Push the bar forward and up until your arms are almost straight.", "Lower slowly to your chest."],
    pt: ["De frente para a barra presa no chão, um pé à frente, segure a ponta com as duas mãos junto ao peito.", "Empurre a barra para a frente e para cima até quase esticar os braços.", "Desça devagar até o peito."],
  },
  "lat-pulldown": {
    name: {"en": "Wide-Grip Lat Pulldown", "pt": "Puxada frontal aberta"},
    en: ["Sit with your thighs under the pads and hold the bar wider than your shoulders.", "Pull the bar to the top of your chest, elbows down, without swinging your body.", "Return slowly until your arms are straight."],
    pt: ["Sente com as coxas presas no apoio e segure a barra mais aberta que os ombros.", "Puxe a barra até o alto do peito, cotovelos para baixo, sem balançar o corpo.", "Volte devagar até esticar os braços."],
  },
  "leg-extensions": {
    name: {"en": "Leg Extensions", "pt": "Cadeira extensora"},
    en: ["Sit on the machine with the pad just above your feet and hold the side handles.", "Straighten your knees until your legs are stretched out in front of you.", "Hold for a second and lower slowly."],
    pt: ["Sente na máquina com o apoio logo acima dos pés e segure as alças laterais.", "Estique os joelhos até as pernas ficarem retas à frente.", "Segure um segundo e desça devagar."],
  },
  "leg-press": {
    name: {"en": "Leg Press", "pt": "Leg press"},
    en: ["Sit with your back and hips against the seat and your feet shoulder-width apart on the platform.", "Release the safety bars and lower the platform until your knees are at about 90°.", "Push through your heels to return, without locking your knees. Put the safety bars back when you finish."],
    pt: ["Sente com as costas e o quadril apoiados e os pés na largura dos ombros na plataforma.", "Solte a trava e desça a plataforma até uns 90° nos joelhos.", "Empurre com os calcanhares para voltar, sem travar os joelhos. Recoloque a trava ao terminar."],
  },
  "low-cable-crossover": {
    name: {"en": "Low Cable Crossover", "pt": "Crossover na polia baixa"},
    en: ["Stand between the low pulleys with a handle in each hand, one foot forward and arms low.", "Raise your hands in an arc until they meet in front of your chest.", "Lower slowly to the start, elbows slightly bent."],
    pt: ["Fique entre as polias baixas com uma alça em cada mão, um pé à frente e braços para baixo.", "Suba as mãos em arco até se encontrarem na frente do peito.", "Desça devagar até o início, cotovelos levemente dobrados."],
  },
  "lying-dumbbell-triceps-extension": {
    name: {"en": "Lying Dumbbell Tricep Extension", "pt": "Tríceps testa com halteres"},
    en: ["Lie on the bench with the dumbbells over your chest, arms straight and palms facing each other.", "Bend your elbows and lower the dumbbells beside your head, keeping your upper arms still.", "Straighten your arms to return."],
    pt: ["Deite no banco com os halteres acima do peito, braços esticados e palmas uma para a outra.", "Dobre os cotovelos e desça os halteres ao lado da cabeça, sem mover a parte de cima dos braços.", "Estique os braços para voltar."],
  },
  "lying-leg-curl": {
    name: {"en": "Lying Leg Curls", "pt": "Mesa flexora"},
    en: ["Lie face down on the machine with the pad just above your heels.", "Bend your knees and bring the pad towards your glutes, keeping your hips on the bench.", "Return slowly until your legs are almost straight."],
    pt: ["Deite de bruços na máquina com o apoio logo acima dos calcanhares.", "Dobre os joelhos e leve o apoio em direção aos glúteos, sem tirar o quadril do banco.", "Volte devagar até quase esticar as pernas."],
  },
  "lying-leg-raise": {
    name: {"en": "Lying Leg Raise", "pt": "Elevação de pernas deitado"},
    en: ["Lie on your back with your legs straight and your arms by your sides.", "Press your lower back into the floor and raise your legs until they point at the ceiling.", "Lower them slowly and stop before your lower back lifts."],
    pt: ["Deite de costas com as pernas esticadas e os braços ao lado do corpo.", "Com a lombar colada no chão, suba as pernas até apontarem para o teto.", "Desça devagar e pare antes de a lombar sair do chão."],
  },
  "machine-chest-press": {
    name: {"en": "Machine Bench Press", "pt": "Supino na máquina"},
    en: ["Sit with your back on the pad and hold the handles at chest height.", "Push the handles forward until your arms are almost straight.", "Return slowly until your hands are beside your chest."],
    pt: ["Sente com as costas no apoio e segure as alças na altura do peito.", "Empurre as alças para a frente até quase esticar os braços.", "Volte devagar até as mãos ficarem ao lado do peito."],
  },
  "machine-shoulder-press": {
    name: {"en": "Machine Shoulder (Military) Press", "pt": "Desenvolvimento na máquina"},
    en: ["Sit with your back on the pad and hold the handles at shoulder height.", "Push the handles up until your arms are almost straight.", "Lower slowly to shoulder height."],
    pt: ["Sente com as costas no apoio e segure as alças na altura dos ombros.", "Empurre as alças para cima até quase esticar os braços.", "Desça devagar até a altura dos ombros."],
  },
  "mountain-climber": {
    name: {"en": "Mountain Climbers", "pt": "Escalador"},
    en: ["Start in a push-up position, with your body in one straight line.", "Bring one knee towards your chest.", "Switch legs quickly and keep alternating, without lifting your hips."],
    pt: ["Comece na posição de flexão, com o corpo em linha reta.", "Traga um joelho em direção ao peito.", "Troque as pernas com rapidez e continue alternando, sem levantar o quadril."],
  },
  "one-arm-dumbbell-row": {
    name: {"en": "One-Arm Dumbbell Row", "pt": "Remada unilateral com halter"},
    en: ["Rest one knee and the hand on the same side on the bench, back straight. Hold the dumbbell with the other hand.", "Pull it to the side of your waist, elbow close to your body.", "Lower slowly until your arm is straight. Finish the set and change sides."],
    pt: ["Apoie no banco um joelho e a mão do mesmo lado, com as costas retas. Segure o halter com a outra mão.", "Puxe até o lado da cintura, com o cotovelo perto do corpo.", "Desça devagar até esticar o braço. Termine a série e troque de lado."],
  },
  "overhead-cable-curl": {
    name: {"en": "Overhead Cable Curl", "pt": "Rosca na polia alta"},
    en: ["Stand between the high pulleys with a handle in each hand, arms open and palms up.", "Bend your elbows and bring your hands beside your head, keeping your upper arms still.", "Straighten your arms slowly."],
    pt: ["Fique entre as polias altas com uma alça em cada mão, braços abertos e palmas para cima.", "Dobre os cotovelos e leve as mãos ao lado da cabeça, sem mover a parte de cima dos braços.", "Estique os braços devagar."],
  },
  "pallof-press": {
    name: {"en": "Pallof Press", "pt": "Pallof press"},
    en: ["Stand sideways to the pulley and hold the handle with both hands against your chest.", "Push your hands straight forward without letting the cable turn your trunk.", "Hold for a moment and return. Finish the set and change sides."],
    pt: ["De lado para a polia, segure a alça com as duas mãos junto ao peito.", "Empurre as mãos para a frente sem deixar o cabo girar o tronco.", "Segure um instante e volte. Termine a série e troque de lado."],
  },
  "palms-in-dumbbell-press": {
    name: {"en": "Standing Palms-In Dumbbell Press", "pt": "Desenvolvimento em pé com pegada neutra"},
    en: ["Stand with the dumbbells at shoulder height, palms facing each other.", "Push them up until your arms are straight, without arching your back.", "Lower slowly to your shoulders."],
    pt: ["Em pé, segure os halteres na altura dos ombros, palmas uma para a outra.", "Empurre para cima até esticar os braços, sem arquear as costas.", "Desça devagar até os ombros."],
  },
  plank: {
    name: {"en": "Plank", "pt": "Prancha"},
    en: ["Support yourself on your forearms and toes, elbows under your shoulders.", "Tighten your stomach and keep your body in one straight line, without letting your hips drop.", "Hold the position and keep breathing."],
    pt: ["Apoie os antebraços e as pontas dos pés no chão, cotovelos embaixo dos ombros.", "Contraia a barriga e mantenha o corpo em linha reta, sem deixar o quadril cair.", "Segure a posição e continue respirando."],
  },
  "plie-dumbbell-squat": {
    name: {"en": "Plie Dumbbell Squat", "pt": "Agachamento plié com halter"},
    en: ["Stand with your feet wide and toes out, holding one dumbbell with both hands between your legs.", "Bend your knees in line with your toes and lower your hips, keeping your trunk upright.", "Push through your heels and stand up."],
    pt: ["Afaste bem os pés, pontas para fora, e segure um halter com as duas mãos entre as pernas.", "Dobre os joelhos na direção das pontas dos pés e desça o quadril, com o tronco ereto.", "Empurre com os calcanhares e fique em pé."],
  },
  "preacher-curl": {
    name: {"en": "Preacher Curl", "pt": "Rosca Scott"},
    en: ["Sit with the back of your upper arms on the pad and hold the bar with your palms up.", "Bend your elbows and bring the bar towards your shoulders.", "Lower slowly until your arms are almost straight."],
    pt: ["Sente com a parte de trás dos braços no apoio e segure a barra com as palmas para cima.", "Dobre os cotovelos e traga a barra em direção aos ombros.", "Desça devagar até quase esticar os braços."],
  },
  "prone-incline-dumbbell-curl": {
    name: {"en": "Dumbbell Prone Incline Curl", "pt": "Rosca com peito apoiado no banco inclinado"},
    en: ["Lie with your chest on an incline bench, arms hanging and palms facing forward.", "Bend your elbows and lift the dumbbells without moving your upper arms.", "Lower slowly until your arms are straight."],
    pt: ["Apoie o peito no banco inclinado, braços soltos e palmas para a frente.", "Dobre os cotovelos e suba os halteres, sem mover a parte de cima dos braços.", "Desça devagar até esticar os braços."],
  },
  pullups: {
    name: {"en": "Pullups", "pt": "Barra fixa pronada"},
    en: ["Hang from the bar with your palms facing forward and your hands wider than your shoulders.", "Pull yourself up until your chin passes the bar, bringing your elbows down.", "Lower slowly until your arms are straight."],
    pt: ["Pendure-se na barra com as palmas para a frente e as mãos mais abertas que os ombros.", "Puxe o corpo até o queixo passar da barra, levando os cotovelos para baixo.", "Desça devagar até esticar os braços."],
  },
  "push-ups": {
    name: {"en": "Pushups", "pt": "Flexão de braço"},
    en: ["Put your hands on the floor a little wider than your shoulders, body in one straight line.", "Lower until your chest almost touches the floor.", "Push the floor away until your arms are straight."],
    pt: ["Apoie as mãos no chão, um pouco mais abertas que os ombros, com o corpo em linha reta.", "Desça até o peito quase tocar o chão.", "Empurre o chão até esticar os braços."],
  },
  "push-ups-close-grip": {
    name: {"en": "Push-Ups - Close Triceps Position", "pt": "Flexão de braço fechada"},
    en: ["Put your hands close together under your chest, body straight from head to heels.", "Lower your chest towards your hands, elbows close to your body.", "Push back up until your arms are straight."],
    pt: ["Apoie as mãos próximas uma da outra, embaixo do peito, com o corpo reto.", "Desça o peito em direção às mãos, com os cotovelos perto do corpo.", "Empurre de volta até esticar os braços."],
  },
  "push-ups-feet-elevated": {
    name: {"en": "Push-Ups With Feet Elevated", "pt": "Flexão de braço com pés elevados"},
    en: ["Rest your feet on a bench and your hands on the floor, a little wider than your shoulders.", "Lower your chest almost to the floor, keeping your body straight.", "Push back up until your arms are straight."],
    pt: ["Apoie os pés em um banco e as mãos no chão, um pouco além da largura dos ombros.", "Desça o peito até quase tocar o chão, com o corpo reto.", "Empurre de volta até esticar os braços."],
  },
  "push-ups-wide": {
    name: {"en": "Push-Up Wide", "pt": "Flexão de braço aberta"},
    en: ["Put your hands on the floor wider than your shoulders, body straight from head to heels.", "Bend your elbows and lower your chest almost to the floor.", "Push back up without letting your hips drop."],
    pt: ["Apoie as mãos no chão além da largura dos ombros, corpo reto da cabeça aos calcanhares.", "Dobre os cotovelos e desça o peito até quase tocar o chão.", "Empurre de volta sem deixar o quadril cair."],
  },
  "reverse-barbell-curl": {
    name: {"en": "Reverse Barbell Curl", "pt": "Rosca inversa com barra"},
    en: ["Stand and hold the bar at shoulder width with your palms facing down, elbows by your sides.", "Bend your elbows and lift the bar to shoulder height, keeping your wrists straight.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure a barra na largura dos ombros com as palmas para baixo e cotovelos junto ao corpo.", "Dobre os cotovelos e suba a barra até a altura dos ombros, com os punhos retos.", "Desça devagar até esticar os braços."],
  },
  "reverse-crunch": {
    name: {"en": "Reverse Crunch", "pt": "Abdominal reverso"},
    en: ["Lie on your back, arms by your sides, hips and knees bent at 90 degrees.", "Curl your hips off the floor and bring your knees towards your chest.", "Lower your hips slowly, without swinging your legs."],
    pt: ["Deite de costas, braços ao lado do corpo, quadril e joelhos dobrados a 90 graus.", "Tire o quadril do chão e leve os joelhos em direção ao peito.", "Desça o quadril devagar, sem balançar as pernas."],
  },
  "reverse-flyes": {
    name: {"en": "Reverse Flyes", "pt": "Crucifixo inverso com halteres"},
    en: ["Bend your knees a little and lean forward with your back straight, dumbbells hanging down.", "Open your arms to the sides up to shoulder height, elbows slightly bent.", "Squeeze your shoulder blades and lower slowly."],
    pt: ["Dobre um pouco os joelhos e incline o tronco com as costas retas, halteres soltos para baixo.", "Abra os braços para os lados até a altura dos ombros, cotovelos levemente dobrados.", "Junte as escápulas e desça devagar."],
  },
  "reverse-grip-bent-over-row": {
    name: {"en": "Reverse Grip Bent-Over Rows", "pt": "Remada curvada com pegada supinada"},
    en: ["Hold the bar with your palms facing forward, bend your knees slightly and lean forward with a straight back.", "Pull the bar to your waist, keeping your elbows close to your body.", "Lower slowly until your arms are straight."],
    pt: ["Segure a barra com as palmas para a frente, dobre um pouco os joelhos e incline o tronco com as costas retas.", "Puxe a barra até a cintura, com os cotovelos perto do corpo.", "Desça devagar até esticar os braços."],
  },
  "reverse-grip-triceps-pushdown": {
    name: {"en": "Reverse Grip Triceps Pushdown", "pt": "Tríceps na polia com pegada supinada"},
    en: ["Hold the bar at the high pulley with your palms up, elbows bent and close to your body.", "Push the bar down until your arms are straight, moving only your forearms.", "Let it rise slowly to the start."],
    pt: ["Segure a barra na polia alta com as palmas para cima, cotovelos dobrados e junto ao corpo.", "Empurre a barra para baixo até esticar os braços, movendo só os antebraços.", "Deixe subir devagar até o início."],
  },
  "romanian-deadlift": {
    name: {"en": "Romanian Deadlift", "pt": "Levantamento terra romeno"},
    en: ["Stand tall and hold the bar in front of your thighs, knees slightly bent.", "Push your hips back and lower the bar close to your legs, back straight, until you feel the back of your thighs stretch.", "Bring your hips forward to stand up again."],
    pt: ["Em pé, segure a barra à frente das coxas, com os joelhos levemente dobrados.", "Leve o quadril para trás e desça a barra perto das pernas, costas retas, até sentir a parte de trás da coxa alongar.", "Leve o quadril para a frente e volte a ficar em pé."],
  },
  "rope-overhead-triceps-extension": {
    name: {"en": "Triceps Overhead Extension with Rope", "pt": "Tríceps francês na corda"},
    en: ["Stand with your back to the pulley, one foot forward, holding the rope behind your head with bent elbows.", "Straighten your arms forward and up without moving your upper arms.", "Bend your elbows slowly and return behind your head."],
    pt: ["De costas para a polia, um pé à frente, segure a corda atrás da cabeça com os cotovelos dobrados.", "Estique os braços para a frente e para cima, sem mover a parte de cima dos braços.", "Dobre os cotovelos devagar e volte para trás da cabeça."],
  },
  "rope-pushdown": {
    name: {"en": "Triceps Pushdown - Rope Attachment", "pt": "Tríceps na corda"},
    en: ["Hold the rope at the high pulley, elbows bent and close to your body.", "Push the rope down until your arms are straight, moving only your forearms.", "Let it rise slowly until your elbows are bent again."],
    pt: ["Segure a corda na polia alta, cotovelos dobrados e junto ao corpo.", "Empurre a corda para baixo até esticar os braços, movendo só os antebraços.", "Deixe subir devagar até dobrar os cotovelos de novo."],
  },
  "rope-straight-arm-pulldown": {
    name: {"en": "Rope Straight-Arm Pulldown", "pt": "Pulldown com corda"},
    en: ["Face the high pulley, hold the rope with straight arms and lean your trunk slightly forward.", "Pull the rope down in an arc to your thighs, keeping your arms almost straight.", "Let it rise slowly to the start."],
    pt: ["De frente para a polia alta, segure a corda com os braços esticados e incline um pouco o tronco.", "Puxe a corda em arco até as coxas, com os braços quase esticados.", "Deixe subir devagar até o início."],
  },
  "russian-twist": {
    name: {"en": "Russian Twist", "pt": "Rotação russa"},
    en: ["Sit on the floor with your knees bent and lean back with your back straight.", "Bring your hands together in front of your chest and turn your torso to one side.", "Return to the middle and turn to the other side, without rushing."],
    pt: ["Sente no chão com os joelhos dobrados e incline o tronco para trás, com as costas retas.", "Junte as mãos à frente do peito e gire o tronco para um lado.", "Volte ao centro e gire para o outro lado, sem pressa."],
  },
  "scapular-pull-up": {
    name: {"en": "Scapular Pull-Up", "pt": "Barra fixa escapular"},
    en: ["Hang from the bar with your arms straight and palms facing forward.", "Without bending your elbows, pull your shoulders down and back to raise your body a little.", "Hold for a moment and lower slowly."],
    pt: ["Pendure-se na barra com os braços esticados e as palmas para a frente.", "Sem dobrar os cotovelos, puxe os ombros para baixo e para trás e suba um pouco o corpo.", "Segure um instante e desça devagar."],
  },
  "seated-barbell-military-press": {
    name: {"en": "Seated Barbell Military Press", "pt": "Desenvolvimento militar sentado"},
    en: ["Sit with your back on the bench and hold the bar in front of your shoulders.", "Push the bar up until your arms are straight over your head.", "Lower slowly to your shoulders."],
    pt: ["Sente com as costas no banco e segure a barra na frente dos ombros.", "Empurre a barra para cima até esticar os braços acima da cabeça.", "Desça devagar até os ombros."],
  },
  "seated-barbell-wrist-curl": {
    name: {"en": "Seated Palm-Up Barbell Wrist Curl", "pt": "Rosca de punho sentado com barra"},
    en: ["Sit with your forearms on your thighs and hold the bar with your palms up, wrists past your knees.", "Let the bar lower by bending your wrists back.", "Curl your wrists up as far as you can, keeping your forearms still."],
    pt: ["Sente com os antebraços sobre as coxas e segure a barra com as palmas para cima, punhos além dos joelhos.", "Deixe a barra descer dobrando os punhos para trás.", "Suba os punhos o máximo que puder, sem mover os antebraços."],
  },
  "seated-bent-over-rear-delt-raise": {
    name: {"en": "Seated Bent-Over Rear Delt Raise", "pt": "Crucifixo inverso sentado"},
    en: ["Sit on the end of a bench, lean forward with a straight back and hold the dumbbells under your legs.", "Raise your arms out to the sides to shoulder height, elbows slightly bent.", "Lower slowly to the start."],
    pt: ["Sente na ponta do banco, incline o tronco com as costas retas e segure os halteres embaixo.", "Abra os braços para os lados até a altura dos ombros, cotovelos levemente dobrados.", "Desça devagar até o início."],
  },
  "seated-cable-row": {
    name: {"en": "Seated Cable Rows", "pt": "Remada baixa no cabo"},
    en: ["Sit tall with your feet on the platform and knees slightly bent, and hold the handle.", "Pull it to your stomach, squeezing your shoulder blades, without leaning back.", "Return slowly until your arms are straight."],
    pt: ["Sente com o tronco ereto, pés na plataforma e joelhos levemente dobrados, e segure o puxador.", "Puxe até a barriga juntando as escápulas, sem jogar o tronco para trás.", "Volte devagar até esticar os braços."],
  },
  "seated-calf-raise": {
    name: {"en": "Seated Calf Raise", "pt": "Panturrilha sentado"},
    en: ["Sit with the pad over your knees and the balls of your feet on the platform, heels low.", "Push through the balls of your feet and lift your heels as high as you can.", "Hold for a moment and lower slowly until your calves stretch."],
    pt: ["Sente com o apoio sobre os joelhos e a parte da frente dos pés na plataforma, calcanhares baixos.", "Empurre com a ponta dos pés e suba os calcanhares o máximo que puder.", "Segure um instante e desça devagar até alongar as panturrilhas."],
  },
  "seated-dumbbell-curl": {
    name: {"en": "Seated Dumbbell Curl", "pt": "Rosca sentado com halteres"},
    en: ["Sit on the end of a bench with a dumbbell in each hand, arms straight by your sides.", "Bend your elbows and lift the dumbbells to your shoulders, turning your palms up.", "Lower slowly until your arms are straight."],
    pt: ["Sente na ponta do banco com um halter em cada mão, braços esticados ao lado do corpo.", "Dobre os cotovelos e suba os halteres até os ombros, girando as palmas para cima.", "Desça devagar até esticar os braços."],
  },
  "seated-leg-curl": {
    name: {"en": "Seated Leg Curl", "pt": "Cadeira flexora"},
    en: ["Sit with your back on the pad and your legs straight, the roller behind your ankles.", "Bend your knees and pull the roller down and back.", "Return slowly until your legs are almost straight."],
    pt: ["Sente com as costas no apoio e as pernas esticadas, o rolo atrás dos tornozelos.", "Dobre os joelhos e puxe o rolo para baixo e para trás.", "Volte devagar até quase esticar as pernas."],
  },
  "seated-side-lateral-raise": {
    name: {"en": "Seated Side Lateral Raise", "pt": "Elevação lateral sentado"},
    en: ["Sit at the end of the bench with a dumbbell in each hand, arms by your sides.", "Lift your arms to the sides up to shoulder height, elbows slightly bent and without swinging.", "Lower slowly."],
    pt: ["Sente na ponta do banco com um halter em cada mão, braços ao lado do corpo.", "Suba os braços para os lados até a altura dos ombros, cotovelos levemente dobrados e sem balançar.", "Desça devagar."],
  },
  "side-lateral-raise": {
    name: {"en": "Side Lateral Raise", "pt": "Elevação lateral"},
    en: ["Stand with a dumbbell in each hand by your sides.", "With your elbows slightly bent, lift your arms to the sides up to shoulder height, without swinging.", "Lower slowly to the start."],
    pt: ["Em pé, segure um halter em cada mão ao lado do corpo.", "Com os cotovelos um pouco dobrados, suba os braços para os lados até a altura dos ombros, sem balançar.", "Desça devagar até o início."],
  },
  "side-plank": {
    name: {"en": "Side Bridge", "pt": "Prancha lateral"},
    en: ["Lie on your side with your legs stretched out and place your hand or forearm on the floor, under your shoulder.", "Lift your hips until your body is in one straight line and raise your other arm.", "Hold without letting your hips drop. Change sides."],
    pt: ["Deite de lado com as pernas esticadas e apoie a mão ou o antebraço no chão, embaixo do ombro.", "Suba o quadril até o corpo ficar em linha reta e eleve o outro braço.", "Segure sem deixar o quadril cair. Troque de lado."],
  },
  "side-to-side-push-up": {
    name: {"en": "Side-to-Side Push-Up", "pt": "Flexão de lado a lado"},
    en: ["Start in a push-up position with your hands under your shoulders.", "Step one hand out to the side and do a push-up.", "Return to the middle and repeat on the other side."],
    pt: ["Comece na posição de flexão, com as mãos embaixo dos ombros.", "Leve uma mão para o lado e faça uma flexão.", "Volte ao centro e repita do outro lado."],
  },
  "single-leg-balance": {
    name: {"en": "Single-Leg Balance", "pt": "Equilíbrio em uma perna"},
    en: ["Stand on one leg with a soft knee and lift the other knee to hip height.", "Hold, looking at a fixed point and keeping your hips level.", "Finish the time and change legs."],
    pt: ["Fique em uma perna só, com o joelho levemente dobrado, e suba o outro joelho até a altura do quadril.", "Segure olhando para um ponto fixo, com o quadril nivelado.", "Complete o tempo e troque de perna."],
  },
  "single-leg-glute-bridge": {
    name: {"en": "Single Leg Glute Bridge", "pt": "Ponte de glúteos unilateral"},
    en: ["Lie on your back with one foot on the floor and the other leg raised.", "Push through your heel and lift your hips, keeping them level.", "Lower slowly. Finish the set and change legs."],
    pt: ["Deite de costas com um pé no chão e a outra perna elevada.", "Empurre com o calcanhar e suba o quadril, mantendo-o nivelado.", "Desça devagar. Termine a série e troque de perna."],
  },
  "sit-up": {
    name: {"en": "Sit-Up", "pt": "Abdominal completo"},
    en: ["Lie on your back, knees bent, feet flat and hands beside your head.", "Contract your abs and raise your trunk towards your thighs, without pulling your neck.", "Lower slowly until your back is on the floor."],
    pt: ["Deite de costas, joelhos dobrados, pés no chão e mãos ao lado da cabeça.", "Contraia o abdômen e suba o tronco em direção às coxas, sem puxar o pescoço.", "Desça devagar até encostar as costas no chão."],
  },
  "smith-machine-bench-press": {
    name: {"en": "Smith Machine Bench Press", "pt": "Supino reto no Smith"},
    en: ["Lie on the bench with the bar over the middle of your chest and grip it wider than your shoulders.", "Unlock the bar and lower it with control to your chest.", "Push it back up until your arms are straight."],
    pt: ["Deite no banco com a barra acima do meio do peito e segure além da largura dos ombros.", "Destrave a barra e desça com controle até o peito.", "Empurre de volta até esticar os braços."],
  },
  "smith-machine-bent-over-row": {
    name: {"en": "Smith Machine Bent Over Row", "pt": "Remada curvada no Smith"},
    en: ["Hold the bar with your palms down, bend your knees slightly and lean forward with a straight back.", "Pull the bar to your trunk, bringing your elbows back.", "Lower slowly until your arms are straight."],
    pt: ["Segure a barra com as palmas para baixo, dobre um pouco os joelhos e incline o tronco com as costas retas.", "Puxe a barra até o tronco, levando os cotovelos para trás.", "Desça devagar até esticar os braços."],
  },
  "smith-machine-calf-raise": {
    name: {"en": "Smith Machine Calf Raise", "pt": "Panturrilha no Smith"},
    en: ["Put the balls of your feet on a step under the bar and rest it on your upper back, heels low.", "Lift your heels as high as you can, keeping your knees straight.", "Hold for a moment and lower slowly."],
    pt: ["Apoie a parte da frente dos pés em um degrau sob a barra e a barra na parte alta das costas, calcanhares baixos.", "Suba os calcanhares o máximo que puder, com os joelhos esticados.", "Segure um instante e desça devagar."],
  },
  "smith-machine-close-grip-bench-press": {
    name: {"en": "Smith Machine Close-Grip Bench Press", "pt": "Supino fechado no Smith"},
    en: ["Lie on the bench and hold the bar at about shoulder width.", "Lower the bar to your chest with your elbows close to your body.", "Push it back up until your arms are straight."],
    pt: ["Deite no banco e segure a barra mais ou menos na largura dos ombros.", "Desça a barra até o peito com os cotovelos perto do corpo.", "Empurre de volta até esticar os braços."],
  },
  "smith-machine-incline-bench-press": {
    name: {"en": "Smith Machine Incline Bench Press", "pt": "Supino inclinado no Smith"},
    en: ["Lie back on an incline bench with the bar over your upper chest, hands wider than your shoulders.", "Unlock the bar and lower it with control to your upper chest.", "Push it back up until your arms are straight."],
    pt: ["Encoste no banco inclinado com a barra acima da parte alta do peito, mãos além da largura dos ombros.", "Destrave a barra e desça com controle até a parte alta do peito.", "Empurre de volta até esticar os braços."],
  },
  "smith-machine-shoulder-press": {
    name: {"en": "Smith Machine Overhead Shoulder Press", "pt": "Desenvolvimento no Smith"},
    en: ["Sit with your back on the bench and hold the bar at shoulder height, hands wider than your shoulders.", "Push the bar up until your arms are straight.", "Lower slowly to shoulder height."],
    pt: ["Sente com as costas no banco e segure a barra na altura dos ombros, mãos além da largura deles.", "Empurre a barra para cima até esticar os braços.", "Desça devagar até a altura dos ombros."],
  },
  "smith-machine-squat": {
    name: {"en": "Smith Machine Squat", "pt": "Agachamento no Smith"},
    en: ["Stand under the bar with it on your upper back, feet slightly forward, and unlock it.", "Bend your hips and knees until your thighs are about level with the floor.", "Push through your feet and stand up."],
    pt: ["Fique sob a barra, apoiada na parte alta das costas, pés um pouco à frente, e destrave.", "Dobre quadril e joelhos até as coxas ficarem quase paralelas ao chão.", "Empurre o chão e fique em pé."],
  },
  "smith-machine-stiff-legged-deadlift": {
    name: {"en": "Smith Machine Stiff-Legged Deadlift", "pt": "Stiff no Smith"},
    en: ["Stand with the bar in front of your thighs, knees slightly bent.", "Push your hips back and lower the bar along your legs with your back straight.", "Return by pushing your hips forward."],
    pt: ["Em pé, com a barra na frente das coxas e joelhos levemente dobrados.", "Leve o quadril para trás e desça a barra rente às pernas, com as costas retas.", "Volte empurrando o quadril para a frente."],
  },
  "smith-machine-upright-row": {
    name: {"en": "Smith Machine Upright Row", "pt": "Remada alta no Smith"},
    en: ["Stand and hold the bar in front of your thighs, palms facing you.", "Pull the bar up close to your body to chest height, leading with your elbows.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure a barra na frente das coxas, palmas para você.", "Puxe a barra rente ao corpo até a altura do peito, subindo os cotovelos.", "Desça devagar até esticar os braços."],
  },
  "split-squat": {
    name: {"en": "Split Squat with Dumbbells", "pt": "Agachamento búlgaro com halteres"},
    en: ["Hold a dumbbell in each hand and rest your back foot on the bench behind you.", "Bend your front knee and lower straight down, with your weight on the front foot.", "Push the floor away and return. Finish the set and change legs."],
    pt: ["Segure um halter em cada mão e apoie o pé de trás no banco.", "Dobre o joelho da frente e desça reto, com o peso no pé da frente.", "Empurre o chão e suba. Termine a série e troque de perna."],
  },
  "standing-barbell-calf-raise": {
    name: {"en": "Standing Barbell Calf Raise", "pt": "Panturrilha em pé com barra"},
    en: ["Rest the bar on your upper back and put the balls of your feet on a step, heels low.", "Lift your heels as high as you can, keeping your knees straight.", "Hold for a moment and lower slowly."],
    pt: ["Apoie a barra na parte alta das costas e a parte da frente dos pés em um degrau, calcanhares baixos.", "Suba os calcanhares o máximo que puder, com os joelhos esticados.", "Segure um instante e desça devagar."],
  },
  "standing-barbell-triceps-extension": {
    name: {"en": "Standing Overhead Barbell Triceps Extension", "pt": "Tríceps francês em pé com barra"},
    en: ["Stand and hold the bar over your head with your arms straight.", "Bend your elbows and lower the bar behind your head, keeping your upper arms still.", "Straighten your arms and push the bar back up."],
    pt: ["Em pé, segure a barra acima da cabeça com os braços esticados.", "Dobre os cotovelos e desça a barra atrás da cabeça, sem mover a parte de cima dos braços.", "Estique os braços e suba a barra de novo."],
  },
  "standing-cable-chest-press": {
    name: {"en": "Standing Cable Chest Press", "pt": "Supino em pé no cabo"},
    en: ["Stand with your back to the pulleys, one foot forward and the handles at chest height.", "Push the handles forward until your arms are almost straight.", "Return slowly until your hands are beside your chest."],
    pt: ["De costas para as polias, um pé à frente, segure as alças na altura do peito.", "Empurre as alças para a frente até quase esticar os braços.", "Volte devagar até as mãos ficarem ao lado do peito."],
  },
  "standing-calf-raise": {
    name: {"en": "Standing Calf Raises", "pt": "Panturrilha em pé na máquina"},
    en: ["Put your shoulders under the pads and the balls of your feet on the step, heels free.", "Push up onto your toes as high as you can and pause.", "Lower slowly until you feel your calves stretch."],
    pt: ["Encaixe os ombros nos apoios e coloque a parte da frente dos pés no degrau, com os calcanhares livres.", "Suba na ponta dos pés o máximo que puder e segure um instante.", "Desça devagar até sentir a panturrilha alongar."],
  },
  "standing-dumbbell-press": {
    name: {"en": "Standing Dumbbell Press", "pt": "Desenvolvimento em pé com halteres"},
    en: ["Stand tall and hold the dumbbells at shoulder height, palms facing forward.", "Tighten your stomach and push them up until your arms are straight, without leaning back.", "Lower slowly to shoulder height."],
    pt: ["Em pé, segure os halteres na altura dos ombros, palmas para a frente.", "Contraia a barriga e empurre para cima até esticar os braços, sem inclinar para trás.", "Desça devagar até a altura dos ombros."],
  },
  "standing-dumbbell-triceps-extension": {
    name: {"en": "Standing Dumbbell Triceps Extension", "pt": "Tríceps francês em pé com halter"},
    en: ["Stand tall and hold one dumbbell with both hands over your head, arms straight.", "Bend your elbows and lower the dumbbell behind your head, elbows pointing up.", "Straighten your arms to return."],
    pt: ["Em pé, segure um halter com as duas mãos acima da cabeça, braços esticados.", "Dobre os cotovelos e desça o halter atrás da cabeça, com os cotovelos apontando para cima.", "Estique os braços para voltar."],
  },
  "standing-military-press": {
    name: {"en": "Standing Military Press", "pt": "Desenvolvimento militar em pé"},
    en: ["Stand and hold the bar at shoulder height, hands a little wider than your shoulders.", "Tighten your stomach and push the bar overhead until your arms are straight, without arching your back.", "Lower slowly to your shoulders."],
    pt: ["Em pé, segure a barra na altura dos ombros, com as mãos um pouco mais abertas que eles.", "Contraia a barriga e empurre a barra acima da cabeça até esticar os braços, sem arquear as costas.", "Desça devagar até os ombros."],
  },
  "stiff-legged-deadlift": {
    name: {"en": "Stiff-Legged Dumbbell Deadlift", "pt": "Stiff com halteres"},
    en: ["Stand holding the dumbbells in front of your thighs, knees slightly bent.", "Push your hips back and lower the dumbbells close to your legs, with your back straight.", "When you feel the back of your thighs stretch, bring your hips forward and stand up."],
    pt: ["Em pé, segure os halteres à frente das coxas, com os joelhos levemente dobrados.", "Leve o quadril para trás e desça os halteres perto das pernas, com as costas retas.", "Ao sentir alongar a parte de trás das coxas, leve o quadril para a frente e suba."],
  },
  "straight-arm-pulldown": {
    name: {"en": "Straight-Arm Pulldown", "pt": "Pulldown com braços estendidos"},
    en: ["Face the high pulley, hold the bar with straight arms and lean your trunk slightly forward.", "Pull the bar down in an arc to your thighs, keeping your arms almost straight.", "Let it rise slowly to the start."],
    pt: ["De frente para a polia alta, segure a barra com os braços esticados e incline um pouco o tronco.", "Puxe a barra em arco até as coxas, com os braços quase esticados.", "Deixe subir devagar até o início."],
  },
  "sumo-deadlift": {
    name: {"en": "Sumo Deadlift", "pt": "Levantamento terra sumô"},
    en: ["Stand with your feet wide and toes out, and grip the bar between your legs.", "With your back straight, push the floor away and stand up, keeping the bar close to you.", "Push your hips back, bend your knees and lower the bar with control."],
    pt: ["Afaste bem os pés, pontas para fora, e segure a barra entre as pernas.", "Com as costas retas, empurre o chão e fique em pé, com a barra perto do corpo.", "Leve o quadril para trás, dobre os joelhos e desça a barra com controle."],
  },
  "superman": {
    name: {"en": "Superman", "pt": "Super-homem"},
    en: ["Lie face down with your arms stretched out in front of you.", "Lift your arms, chest and legs a little off the floor at the same time.", "Hold for two seconds, looking at the floor, and lower slowly."],
    pt: ["Deite de barriga para baixo com os braços esticados à frente.", "Tire um pouco do chão os braços, o peito e as pernas ao mesmo tempo.", "Segure dois segundos, olhando para o chão, e desça devagar."],
  },
  "t-bar-row": {
    name: {"en": "T-Bar Row with Handle", "pt": "Remada cavalinho"},
    en: ["Stand over the bar, bend your knees slightly, lean forward with a straight back and hold the handle.", "Pull the weight towards your trunk, bringing your elbows back.", "Lower slowly until your arms are straight."],
    pt: ["Fique sobre a barra, dobre um pouco os joelhos, incline o tronco com as costas retas e segure o pegador.", "Puxe o peso em direção ao tronco, levando os cotovelos para trás.", "Desça devagar até esticar os braços."],
  },
  "thigh-abductor": {
    name: {"en": "Thigh Abductor", "pt": "Cadeira abdutora"},
    en: ["Sit with your back on the pad, legs together and the pads on the outside of your thighs.", "Push your legs apart as far as is comfortable.", "Bring them back slowly without letting the weight drop."],
    pt: ["Sente com as costas no apoio, pernas juntas e as almofadas na parte de fora das coxas.", "Empurre as pernas para fora até onde for confortável.", "Volte devagar, sem deixar o peso bater."],
  },
  "thigh-adductor": {
    name: {"en": "Thigh Adductor", "pt": "Cadeira adutora"},
    en: ["Sit with your back on the pad, legs apart and the pads on the inside of your thighs.", "Squeeze your legs together until the pads almost touch.", "Open slowly until you feel a light stretch."],
    pt: ["Sente com as costas no apoio, pernas abertas e as almofadas na parte de dentro das coxas.", "Feche as pernas até as almofadas quase se tocarem.", "Abra devagar até sentir um leve alongamento."],
  },
  "toe-walk": {
    name: {"en": "Toe Walk", "pt": "Caminhada na ponta dos pés"},
    en: ["Stand tall and rise onto the balls of your feet.", "Walk with short steps, keeping your heels off the floor.", "Keep your body upright and finish the distance or time with control."],
    pt: ["Fique ereto e suba na ponta dos pés.", "Caminhe com passos curtos, sem encostar os calcanhares no chão.", "Mantenha o corpo ereto e complete a distância ou o tempo com controle."],
  },
  "trap-bar-deadlift": {
    name: {"en": "Trap Bar Deadlift", "pt": "Levantamento terra com barra hexagonal"},
    en: ["Stand inside the bar, bend your hips and knees and hold the side handles.", "With your back straight, push the floor away and stand up.", "Lower the bar with control, hips back and knees bent."],
    pt: ["Fique dentro da barra, dobre quadril e joelhos e segure as alças laterais.", "Com as costas retas, empurre o chão e fique em pé.", "Desça a barra com controle, levando o quadril para trás e dobrando os joelhos."],
  },
  "tricep-dumbbell-kickback": {
    name: {"en": "Tricep Dumbbell Kickback", "pt": "Tríceps coice com halteres"},
    en: ["Hold a dumbbell in each hand and lean forward with your back straight, upper arms close to your body.", "Straighten your elbows and take the dumbbells back, without moving your upper arms.", "Bend your elbows slowly to return."],
    pt: ["Segure um halter em cada mão e incline o tronco com as costas retas, braços junto ao corpo.", "Estique os cotovelos e leve os halteres para trás, sem mover a parte de cima dos braços.", "Dobre os cotovelos devagar para voltar."],
  },
  "triceps-pushdown": {
    name: {"en": "Triceps Pushdown", "pt": "Tríceps na polia"},
    en: ["Stand facing the high pulley and hold the bar with your palms down, elbows by your sides.", "Push the bar down until your arms are straight, moving only your forearms.", "Return slowly to the start."],
    pt: ["De frente para a polia alta, segure a barra com as palmas para baixo e os cotovelos junto ao corpo.", "Empurre a barra para baixo até esticar os braços, movendo só os antebraços.", "Volte devagar ao início."],
  },
  "two-hand-kettlebell-swing": {
    name: {"en": "Kettlebell Swing", "pt": "Balanço com kettlebell"},
    en: ["Stand with your feet a little wider than your shoulders and hold the kettlebell with both hands.", "Push your hips back, with your back straight, and let the kettlebell swing between your legs.", "Drive your hips forward so it rises to about chest height, then let it swing back into the next rep."],
    pt: ["Fique com os pés um pouco mais abertos que os ombros e segure o kettlebell com as duas mãos.", "Leve o quadril para trás, com as costas retas, e deixe o kettlebell passar entre as pernas.", "Leve o quadril para a frente com força, até o peso subir à altura do peito, e deixe-o voltar para a próxima repetição."],
  },
  "underhand-cable-pulldown": {
    name: {"en": "Underhand Cable Pulldowns", "pt": "Puxada supinada"},
    en: ["Sit with your thighs under the pad and hold the bar at shoulder width, palms facing you.", "Pull the bar to your upper chest, bringing your elbows down and back.", "Let it rise slowly until your arms are straight."],
    pt: ["Sente com as coxas presas no apoio e segure a barra na largura dos ombros, palmas para você.", "Puxe a barra até a parte alta do peito, levando os cotovelos para baixo e para trás.", "Deixe subir devagar até esticar os braços."],
  },
  "upright-barbell-row": {
    name: {"en": "Upright Barbell Row", "pt": "Remada alta com barra"},
    en: ["Stand tall and hold the bar in front of your thighs, hands a little closer than your shoulders.", "Pull the bar up close to your body, leading with your elbows, up to chest height.", "Lower slowly."],
    pt: ["Em pé, segure a barra à frente das coxas, com as mãos um pouco mais fechadas que os ombros.", "Puxe a barra para cima perto do corpo, guiando com os cotovelos, até a altura do peito.", "Desça devagar."],
  },
  "v-bar-pulldown": {
    name: {"en": "V-Bar Pulldown", "pt": "Puxada com triângulo"},
    en: ["Sit with your thighs under the pad and hold the V-bar, palms facing each other.", "Pull the handle to your upper chest, bringing your elbows down and back.", "Let it rise slowly until your arms are straight."],
    pt: ["Sente com as coxas presas no apoio e segure o triângulo, palmas uma para a outra.", "Puxe até a parte alta do peito, levando os cotovelos para baixo e para trás.", "Deixe subir devagar até esticar os braços."],
  },
  "wide-grip-barbell-curl": {
    name: {"en": "Wide-Grip Standing Barbell Curl", "pt": "Rosca direta com pegada aberta"},
    en: ["Stand and hold the bar wider than your shoulders, palms facing forward.", "Bend your elbows and lift the bar to your shoulders, keeping your elbows by your sides.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure a barra além da largura dos ombros, palmas para a frente.", "Dobre os cotovelos e suba a barra até os ombros, com os cotovelos junto ao corpo.", "Desça devagar até esticar os braços."],
  },
  "wide-stance-barbell-squat": {
    name: {"en": "Wide Stance Barbell Squat", "pt": "Agachamento com base aberta"},
    en: ["Stand with the bar on your upper back, feet wider than your shoulders and toes out.", "Lower your hips with your knees in line with your toes and your chest up.", "Push through your feet and stand up."],
    pt: ["Apoie a barra na parte alta das costas, pés além da largura dos ombros e pontas para fora.", "Desça o quadril com os joelhos na direção das pontas dos pés e o peito aberto.", "Empurre o chão e fique em pé."],
  },
  "zercher-squat": {
    name: {"en": "Zercher Squats", "pt": "Agachamento Zercher"},
    en: ["Hold the bar in the crook of your elbows, close to your body, feet at shoulder width.", "Lower your hips until your thighs are about level with the floor, chest up.", "Push through your feet and stand up."],
    pt: ["Segure a barra na dobra dos cotovelos, perto do corpo, pés na largura dos ombros.", "Desça o quadril até as coxas ficarem quase paralelas ao chão, com o peito aberto.", "Empurre o chão e fique em pé."],
  },
};
