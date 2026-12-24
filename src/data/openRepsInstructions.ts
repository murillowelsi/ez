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
  "barbell-squat": {
    name: {"en": "Barbell Squat", "pt": "Agachamento com barra"},
    en: ["Rest the bar on your upper back, below your neck. Feet shoulder-width apart, toes slightly out.", "Bend your hips and knees and go down with your back straight and chest up, until your thighs are about parallel to the floor.", "Push the floor away and stand up, keeping your knees in line with your feet."],
    pt: ["Apoie a barra na parte alta das costas, abaixo do pescoço. Pés na largura dos ombros, pontas um pouco para fora.", "Dobre quadril e joelhos e desça com as costas retas e o peito aberto, até as coxas ficarem quase paralelas ao chão.", "Empurre o chão e suba, com os joelhos na direção dos pés."],
  },
  "bent-over-barbell-row": {
    name: {"en": "Bent Over Barbell Row", "pt": "Remada curvada com barra"},
    en: ["Hold the bar with your palms facing you, bend your knees slightly and lean forward with your back straight.", "Pull the bar to your stomach, keeping your elbows close, and squeeze your shoulder blades.", "Lower slowly until your arms are straight, without lifting your upper body."],
    pt: ["Segure a barra com as palmas voltadas para você, dobre um pouco os joelhos e incline o tronco com as costas retas.", "Puxe a barra até a barriga, cotovelos perto do corpo, juntando as escápulas.", "Desça devagar até esticar os braços, sem levantar o tronco."],
  },
  "bird-dog": {
    name: {"en": "Bird Dog", "pt": "Bird dog"},
    en: ["Start on your hands and knees, with your hands under your shoulders and your knees under your hips.", "Reach one arm forward and stretch the opposite leg back until both are level with your body.", "Pause without letting your hips tilt, return slowly, and repeat on the other side."],
    pt: ["Fique de quatro apoios, com as mãos embaixo dos ombros e os joelhos embaixo do quadril.", "Estenda um braço à frente e a perna oposta para trás, até ficarem na altura do corpo.", "Segure sem deixar o quadril girar, volte devagar e repita do outro lado."],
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
  "copenhagen-plank": {
    name: {"en": "Copenhagen Side Plank", "pt": "Prancha lateral com adução do quadril"},
    en: ["Lie on your side with your forearm on the floor and your top foot resting on a bench.", "Lift your hips until your body is straight, supported by your forearm and your top leg.", "Lift your bottom leg towards the bench and hold, keeping your body in a straight line. Change sides."],
    pt: ["Deite de lado, com o antebraço no chão e o pé de cima apoiado em um banco.", "Suba o quadril até o corpo ficar reto, apoiado no antebraço e na perna de cima.", "Suba a perna de baixo em direção ao banco e segure, com o corpo alinhado. Troque de lado."],
  },
  "dumbbell-bench-press": {
    name: {"en": "Dumbbell Bench Press", "pt": "Supino reto com halteres"},
    en: ["Lie on the bench with a dumbbell in each hand above your chest, feet flat on the floor.", "Lower with control until your elbows are about level with the bench.", "Push the dumbbells back up until your arms are straight."],
    pt: ["Deite no banco com um halter em cada mão acima do peito e os pés firmes no chão.", "Desça com controle até os cotovelos ficarem mais ou menos na altura do banco.", "Empurre os halteres para cima até esticar os braços."],
  },
  "dumbbell-renegade-row": {
    name: {"en": "Dumbbell Renegade Row", "pt": "Remada renegada com halteres"},
    en: ["Get into a push-up position with each hand on a dumbbell and your feet apart.", "Pull one dumbbell to your waist without turning your hips.", "Lower it with control and repeat with the other arm."],
    pt: ["Fique na posição de flexão, com cada mão em um halter e os pés afastados.", "Puxe um halter até a cintura sem girar o quadril.", "Desça com controle e repita com o outro braço."],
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
  "leg-press": {
    name: {"en": "Leg Press", "pt": "Leg press"},
    en: ["Sit with your back and hips against the seat and your feet shoulder-width apart on the platform.", "Release the safety bars and lower the platform until your knees are at about 90°.", "Push through your heels to return, without locking your knees. Put the safety bars back when you finish."],
    pt: ["Sente com as costas e o quadril apoiados e os pés na largura dos ombros na plataforma.", "Solte a trava e desça a plataforma até uns 90° nos joelhos.", "Empurre com os calcanhares para voltar, sem travar os joelhos. Recoloque a trava ao terminar."],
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
  "side-lateral-raise": {
    name: {"en": "Side Lateral Raise", "pt": "Elevação lateral"},
    en: ["Stand with a dumbbell in each hand by your sides.", "With your elbows slightly bent, lift your arms to the sides up to shoulder height, without swinging.", "Lower slowly to the start."],
    pt: ["Em pé, segure um halter em cada mão ao lado do corpo.", "Com os cotovelos um pouco dobrados, suba os braços para os lados até a altura dos ombros, sem balançar.", "Desça devagar até o início."],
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
  "standing-calf-raise": {
    name: {"en": "Standing Calf Raises", "pt": "Panturrilha em pé na máquina"},
    en: ["Put your shoulders under the pads and the balls of your feet on the step, heels free.", "Push up onto your toes as high as you can and pause.", "Lower slowly until you feel your calves stretch."],
    pt: ["Encaixe os ombros nos apoios e coloque a parte da frente dos pés no degrau, com os calcanhares livres.", "Suba na ponta dos pés o máximo que puder e segure um instante.", "Desça devagar até sentir a panturrilha alongar."],
  },
  "standing-military-press": {
    name: {"en": "Standing Military Press", "pt": "Desenvolvimento militar em pé"},
    en: ["Stand and hold the bar at shoulder height, hands a little wider than your shoulders.", "Tighten your stomach and push the bar overhead until your arms are straight, without arching your back.", "Lower slowly to your shoulders."],
    pt: ["Em pé, segure a barra na altura dos ombros, com as mãos um pouco mais abertas que eles.", "Contraia a barriga e empurre a barra acima da cabeça até esticar os braços, sem arquear as costas.", "Desça devagar até os ombros."],
  },
  "toe-walk": {
    name: {"en": "Toe Walk", "pt": "Caminhada na ponta dos pés"},
    en: ["Stand tall and rise onto the balls of your feet.", "Walk with short steps, keeping your heels off the floor.", "Keep your body upright and finish the distance or time with control."],
    pt: ["Fique ereto e suba na ponta dos pés.", "Caminhe com passos curtos, sem encostar os calcanhares no chão.", "Mantenha o corpo ereto e complete a distância ou o tempo com controle."],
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
};
