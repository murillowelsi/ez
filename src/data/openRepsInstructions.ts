/**
 * The name of each animated exercise and how to do it, in the app's two languages. Shortened from the
 * OpenReps / free-exercise-db texts (public domain); the Portuguese is our own.
 */
export const openRepsInstructions: Record<string, { name: { en: string; pt: string }; en: string[]; pt: string[] }> = {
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
  "barbell-hip-thrust": {
    name: {"en": "Barbell Hip Thrust", "pt": "Elevação de quadril com barra"},
    en: ["Rest your upper back on the bench, with the padded bar over your hips and your feet flat on the floor.", "Push through your heels and lift your hips until your body is in line from shoulders to knees.", "Squeeze your glutes for a moment and lower slowly."],
    pt: ["Apoie a parte alta das costas no banco, com a barra acolchoada sobre o quadril e os pés no chão.", "Empurre com os calcanhares e suba o quadril até alinhar ombros, quadril e joelhos.", "Contraia os glúteos por um instante e desça devagar."],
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
  burpee: {
    name: {"en": "Burpees", "pt": "Burpee"},
    en: ["From standing, squat and put your hands on the floor in front of you.", "Jump your feet back into a push-up position and do a push-up.", "Jump your feet back to your hands and jump up."],
    pt: ["Em pé, agache e apoie as mãos no chão à sua frente.", "Leve os pés para trás com um salto, até a posição de flexão, e faça uma flexão.", "Traga os pés de volta para perto das mãos e salte para cima."],
  },
  "cable-crossover": {
    name: {"en": "Cable Crossover", "pt": "Crossover na polia"},
    en: ["Set the pulleys high, hold a handle in each hand and take a step forward, leaning slightly.", "With your elbows slightly bent, bring your hands together in front of you in a wide arc.", "Return slowly until you feel your chest stretch."],
    pt: ["Deixe as polias no alto, segure um puxador em cada mão e dê um passo à frente, com o tronco levemente inclinado.", "Com os cotovelos um pouco dobrados, junte as mãos à frente do corpo em um arco amplo.", "Volte devagar até sentir o peito alongar."],
  },
  "cable-wood-chop": {
    name: {"en": "Standing Cable Wood Chop", "pt": "Lenhador no cabo"},
    en: ["Set the pulley high and stand side-on to it. Hold the handle with both hands, arms almost straight.", "Pull the handle down across your body to the opposite knee, turning your torso and hips.", "Return slowly with control. Finish the set and change sides."],
    pt: ["Deixe a polia no alto e fique de lado para ela. Segure o puxador com as duas mãos, braços quase esticados.", "Puxe em diagonal até o joelho oposto, girando o tronco e o quadril.", "Volte devagar, com controle. Termine a série e troque de lado."],
  },
  "chin-up": {
    name: {"en": "Chin-Up", "pt": "Barra fixa supinada"},
    en: ["Hang from the bar with your palms facing you, hands about shoulder-width apart.", "Pull yourself up until your chin passes the bar, elbows close to your body.", "Lower slowly until your arms are straight."],
    pt: ["Pendure-se na barra com as palmas viradas para você, mãos na largura dos ombros.", "Puxe o corpo até o queixo passar da barra, com os cotovelos próximos ao tronco.", "Desça devagar até esticar os braços."],
  },
  "close-grip-bench-press": {
    name: {"en": "Close-Grip Barbell Bench Press", "pt": "Supino fechado com barra"},
    en: ["Lie on the bench and hold the bar at shoulder width, arms straight over your chest.", "Lower it to the middle of your chest, keeping your elbows close to your body.", "Push up until your arms are straight."],
    pt: ["Deite no banco e segure a barra na largura dos ombros, braços esticados acima do peito.", "Desça até o meio do peito, com os cotovelos próximos ao corpo.", "Empurre até esticar os braços."],
  },
  "copenhagen-plank": {
    name: {"en": "Copenhagen Side Plank", "pt": "Prancha lateral com adução do quadril"},
    en: ["Lie on your side with your forearm on the floor and your top foot resting on a bench.", "Lift your hips until your body is straight, supported by your forearm and your top leg.", "Lift your bottom leg towards the bench and hold, keeping your body in a straight line. Change sides."],
    pt: ["Deite de lado, com o antebraço no chão e o pé de cima apoiado em um banco.", "Suba o quadril até o corpo ficar reto, apoiado no antebraço e na perna de cima.", "Suba a perna de baixo em direção ao banco e segure, com o corpo alinhado. Troque de lado."],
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
  "dumbbell-bench-press": {
    name: {"en": "Dumbbell Bench Press", "pt": "Supino reto com halteres"},
    en: ["Lie on the bench with a dumbbell in each hand above your chest, feet flat on the floor.", "Lower with control until your elbows are about level with the bench.", "Push the dumbbells back up until your arms are straight."],
    pt: ["Deite no banco com um halter em cada mão acima do peito e os pés firmes no chão.", "Desça com controle até os cotovelos ficarem mais ou menos na altura do banco.", "Empurre os halteres para cima até esticar os braços."],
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
  "dumbbell-renegade-row": {
    name: {"en": "Dumbbell Renegade Row", "pt": "Remada renegada com halteres"},
    en: ["Get into a push-up position with each hand on a dumbbell and your feet apart.", "Pull one dumbbell to your waist without turning your hips.", "Lower it with control and repeat with the other arm."],
    pt: ["Fique na posição de flexão, com cada mão em um halter e os pés afastados.", "Puxe um halter até a cintura sem girar o quadril.", "Desça com controle e repita com o outro braço."],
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
  "front-dumbbell-raise": {
    name: {"en": "Front Two-Dumbbell Raise", "pt": "Elevação frontal com halteres"},
    en: ["Stand tall with the dumbbells in front of your thighs, palms facing your legs.", "Lift both arms forward to shoulder height, elbows slightly bent and without swinging.", "Lower slowly."],
    pt: ["Em pé, segure os halteres à frente das coxas, palmas viradas para as pernas.", "Suba os dois braços à frente até a altura dos ombros, cotovelos levemente dobrados e sem balançar.", "Desça devagar."],
  },
  "glute-bridge": {
    name: {"en": "Butt Lift (Bridge)", "pt": "Ponte de glúteos"},
    en: ["Lie on your back with your knees bent, feet on the floor and arms by your sides.", "Push through your heels and lift your hips until your body is in line from shoulders to knees.", "Squeeze your glutes for a moment and lower slowly."],
    pt: ["Deite de costas, joelhos dobrados, pés no chão e braços ao lado do corpo.", "Empurre com os calcanhares e suba o quadril até alinhar ombros, quadril e joelhos.", "Contraia os glúteos por um instante e desça devagar."],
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
  "hammer-curl": {
    name: {"en": "Hammer Curls", "pt": "Rosca martelo"},
    en: ["Stand with a dumbbell in each hand, palms facing your body and elbows by your sides.", "Bend your elbows and lift the dumbbells to shoulder height without turning your wrists.", "Lower slowly until your arms are straight."],
    pt: ["Em pé, segure um halter em cada mão, palmas voltadas para o corpo e cotovelos junto ao tronco.", "Dobre os cotovelos e suba os halteres até a altura dos ombros, sem girar os punhos.", "Desça devagar até esticar os braços."],
  },
  "hanging-leg-raise": {
    name: {"en": "Hanging Leg Raise", "pt": "Elevação de pernas na barra"},
    en: ["Hang from the bar with your arms straight and your legs together.", "Lift your legs in front of you until your thighs are at least level with your hips, without swinging.", "Lower slowly to the start."],
    pt: ["Pendure-se na barra com os braços esticados e as pernas juntas.", "Suba as pernas à frente até as coxas chegarem pelo menos à altura do quadril, sem balançar.", "Desça devagar até o início."],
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
  "incline-treadmill-walk": {
    name: {"en": "Incline Treadmill Walk", "pt": "Caminhada na esteira inclinada"},
    en: ["Set the treadmill to an incline and a pace you can keep without holding the rails.", "Walk tall, with your chest up and your arms swinging naturally.", "Lower the incline and slow down gradually before you stop."],
    pt: ["Ajuste a inclinação e um ritmo que você consiga manter sem segurar nas barras.", "Caminhe com o tronco ereto, o peito aberto e os braços soltos.", "Baixe a inclinação e reduza o ritmo aos poucos antes de parar."],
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
  plank: {
    name: {"en": "Plank", "pt": "Prancha"},
    en: ["Support yourself on your forearms and toes, elbows under your shoulders.", "Tighten your stomach and keep your body in one straight line, without letting your hips drop.", "Hold the position and keep breathing."],
    pt: ["Apoie os antebraços e as pontas dos pés no chão, cotovelos embaixo dos ombros.", "Contraia a barriga e mantenha o corpo em linha reta, sem deixar o quadril cair.", "Segure a posição e continue respirando."],
  },
  "preacher-curl": {
    name: {"en": "Preacher Curl", "pt": "Rosca Scott"},
    en: ["Sit with the back of your upper arms on the pad and hold the bar with your palms up.", "Bend your elbows and bring the bar towards your shoulders.", "Lower slowly until your arms are almost straight."],
    pt: ["Sente com a parte de trás dos braços no apoio e segure a barra com as palmas para cima.", "Dobre os cotovelos e traga a barra em direção aos ombros.", "Desça devagar até quase esticar os braços."],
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
  "reverse-flyes": {
    name: {"en": "Reverse Flyes", "pt": "Crucifixo inverso com halteres"},
    en: ["Bend your knees a little and lean forward with your back straight, dumbbells hanging down.", "Open your arms to the sides up to shoulder height, elbows slightly bent.", "Squeeze your shoulder blades and lower slowly."],
    pt: ["Dobre um pouco os joelhos e incline o tronco com as costas retas, halteres soltos para baixo.", "Abra os braços para os lados até a altura dos ombros, cotovelos levemente dobrados.", "Junte as escápulas e desça devagar."],
  },
  "romanian-deadlift": {
    name: {"en": "Romanian Deadlift", "pt": "Levantamento terra romeno"},
    en: ["Stand tall and hold the bar in front of your thighs, knees slightly bent.", "Push your hips back and lower the bar close to your legs, back straight, until you feel the back of your thighs stretch.", "Bring your hips forward to stand up again."],
    pt: ["Em pé, segure a barra à frente das coxas, com os joelhos levemente dobrados.", "Leve o quadril para trás e desça a barra perto das pernas, costas retas, até sentir a parte de trás da coxa alongar.", "Leve o quadril para a frente e volte a ficar em pé."],
  },
  "russian-twist": {
    name: {"en": "Russian Twist", "pt": "Rotação russa"},
    en: ["Sit on the floor with your knees bent and lean back with your back straight.", "Bring your hands together in front of your chest and turn your torso to one side.", "Return to the middle and turn to the other side, without rushing."],
    pt: ["Sente no chão com os joelhos dobrados e incline o tronco para trás, com as costas retas.", "Junte as mãos à frente do peito e gire o tronco para um lado.", "Volte ao centro e gire para o outro lado, sem pressa."],
  },
  "seated-cable-row": {
    name: {"en": "Seated Cable Rows", "pt": "Remada baixa no cabo"},
    en: ["Sit tall with your feet on the platform and knees slightly bent, and hold the handle.", "Pull it to your stomach, squeezing your shoulder blades, without leaning back.", "Return slowly until your arms are straight."],
    pt: ["Sente com o tronco ereto, pés na plataforma e joelhos levemente dobrados, e segure o puxador.", "Puxe até a barriga juntando as escápulas, sem jogar o tronco para trás.", "Volte devagar até esticar os braços."],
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
  "split-squat": {
    name: {"en": "Split Squat with Dumbbells", "pt": "Agachamento búlgaro com halteres"},
    en: ["Hold a dumbbell in each hand and rest your back foot on the bench behind you.", "Bend your front knee and lower straight down, with your weight on the front foot.", "Push the floor away and return. Finish the set and change legs."],
    pt: ["Segure um halter em cada mão e apoie o pé de trás no banco.", "Dobre o joelho da frente e desça reto, com o peso no pé da frente.", "Empurre o chão e suba. Termine a série e troque de perna."],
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
  "superman": {
    name: {"en": "Superman", "pt": "Super-homem"},
    en: ["Lie face down with your arms stretched out in front of you.", "Lift your arms, chest and legs a little off the floor at the same time.", "Hold for two seconds, looking at the floor, and lower slowly."],
    pt: ["Deite de barriga para baixo com os braços esticados à frente.", "Tire um pouco do chão os braços, o peito e as pernas ao mesmo tempo.", "Segure dois segundos, olhando para o chão, e desça devagar."],
  },
  "toe-walk": {
    name: {"en": "Toe Walk", "pt": "Caminhada na ponta dos pés"},
    en: ["Stand tall and rise onto the balls of your feet.", "Walk with short steps, keeping your heels off the floor.", "Keep your body upright and finish the distance or time with control."],
    pt: ["Fique ereto e suba na ponta dos pés.", "Caminhe com passos curtos, sem encostar os calcanhares no chão.", "Mantenha o corpo ereto e complete a distância ou o tempo com controle."],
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
  "upright-barbell-row": {
    name: {"en": "Upright Barbell Row", "pt": "Remada alta com barra"},
    en: ["Stand tall and hold the bar in front of your thighs, hands a little closer than your shoulders.", "Pull the bar up close to your body, leading with your elbows, up to chest height.", "Lower slowly."],
    pt: ["Em pé, segure a barra à frente das coxas, com as mãos um pouco mais fechadas que os ombros.", "Puxe a barra para cima perto do corpo, guiando com os cotovelos, até a altura do peito.", "Desça devagar."],
  },
};
