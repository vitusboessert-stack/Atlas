import type { ExerciseDefinition, TemplateExercise } from '../types/atlas';

export const EXERCISE_CATALOG: ExerciseDefinition[] = [
  {
    id: 'ab_wheel',
    name: 'Ab Wheel',
    bodyPart: 'Core',
    category: 'Bodyweight',
    primaryMuscle: 'Rectus Abdominis',
    secondaryMuscles: ['Transversus Abdominis', 'Latissimus', 'Schultern'],
    motionType: 'ab_wheel',
    tempo: '3-1-1-0',
    defaultRestSeconds: 90,
    incrementKg: 0,
    isCompound: false,
    tips: [
      'Becken leicht nach hinten kippen (Posterior Pelvic Tilt), um ein Hohlkreuz zu vermeiden.',
      'Arme gestreckt lassen und nur so weit nach vorne rollen, wie der Rumpf stabil bleibt.',
      'Aus dem tiefen Bauch heraus zurückziehen, nicht über die Hüftbeuger.'
    ],
    mistakes: [
      'Durchhängende Lendenwirbelsäule am tiefsten Punkt',
      'Zu schnelles Fallen in die Endposition ohne Rumpfspannung'
    ]
  },
  {
    id: 'arnold_press_dumbbell',
    name: 'Arnold Press (Dumbbell)',
    bodyPart: 'Shoulders',
    category: 'Dumbbell',
    primaryMuscle: 'Vorderer & Seitlicher Delta',
    secondaryMuscles: ['Trizeps', 'Oberer Trapez'],
    motionType: 'overhead_press',
    tempo: '2-0-1-1',
    defaultRestSeconds: 120,
    incrementKg: 2,
    isCompound: true,
    tips: [
      'Starte mit den Handflächen zu dir gedreht auf Kinnhöhe und rotiere flüssig nach außen.',
      'Bauch und Gesäß fest anspannen, um im Oberkörper nicht nach hinten auszuweichen.',
      'Ellbogen am oberen Punkt nicht komplett einrasten, Spannung auf der Schulter halten.'
    ],
    mistakes: [
      'Zu frühe Rotation bevor die Hanteln auf Stirnhöhe sind',
      'Schwung aus dem unteren Rücken holen'
    ]
  },
  {
    id: 'back_extension',
    name: 'Back Extension',
    bodyPart: 'Back',
    category: 'Bodyweight',
    primaryMuscle: 'Rückenstrecker (Erector Spinae)',
    secondaryMuscles: ['Gluteus Maximus', 'Beinbeuger'],
    motionType: 'deadlift',
    tempo: '2-1-1-1',
    defaultRestSeconds: 90,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Polster knapp unterhalb der Hüftknochen platzieren, damit sich die Hüfte frei beugen kann.',
      'Bewegung über die Hüfte einleiten, Wirbelsäule neutral halten.',
      'Am obersten Punkt nicht überstrecken – eine gerade Linie von Fersen bis Kopf genügt.'
    ],
    mistakes: [
      'Hyperextension der Lendenwirbelsäule oben',
      'Zu hohes Gewicht mit eingerundetem Rücken'
    ]
  },
  {
    id: 'bench_press_barbell',
    name: 'Bench Press (Barbell)',
    bodyPart: 'Chest',
    category: 'Barbell',
    primaryMuscle: 'Pectoralis Major',
    secondaryMuscles: ['Vorderer Delta', 'Trizeps'],
    motionType: 'bench_press',
    tempo: '3-1-1-0',
    defaultRestSeconds: 150,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Schulterblätter zusammen und nach unten in die Bank ziehen ("in die Hosentaschen stecken").',
      'Füße fest in den Boden drücken (Leg Drive) und leichte natürliche Brücke im Rücken halten.',
      'Stange kontrolliert bis zum unteren Brustbein senken und leicht diagonal Richtung Schulter drücken.'
    ],
    mistakes: [
      'Ellbogen im 90-Grad-Winkel abspreizen (besser 45–60 Grad)',
      'Abprallen lassen der Stange auf dem Brustkorb'
    ]
  },
  {
    id: 'bent_over_row_dumbbell',
    name: 'Bent Over One Arm Row (Dumbbell)',
    bodyPart: 'Back',
    category: 'Dumbbell',
    primaryMuscle: 'Latissimus Dorsi',
    secondaryMuscles: ['Rhomboiden', 'Hinterer Delta', 'Bizeps'],
    motionType: 'row',
    tempo: '2-1-1-1',
    defaultRestSeconds: 90,
    incrementKg: 2,
    isCompound: true,
    tips: [
      'Rücken parallel und stabil halten, eine Hand stützt aktiv auf der Bank ab.',
      'Hantel bogenförmig Richtung Hüfte ziehen ("in die Tasche"), nicht senkrecht zur Schulter.',
      'Unten eine volle Dehnung des Latissimus zulassen, ohne den Oberkörper aufzudrehen.'
    ],
    mistakes: [
      'Schwungvolles Aufdrehen der Brustwirbelsäule',
      'Ziehen aus dem Bizeps statt aus dem Ellbogen'
    ]
  },
  {
    id: 'bicep_curl_dumbbell',
    name: 'Bicep Curl (Dumbbell)',
    bodyPart: 'Arms',
    category: 'Dumbbell',
    primaryMuscle: 'Biceps Brachii',
    secondaryMuscles: ['Brachialis', 'Unterarme'],
    motionType: 'curl',
    tempo: '3-0-1-1',
    defaultRestSeconds: 90,
    incrementKg: 1,
    isCompound: false,
    tips: [
      'Oberarme fixiert neben dem Oberkörper halten – Ellbogen wandern nicht nach vorne.',
      'Handgelenke während der Aufwärtsbewegung leicht nach außen supinieren.',
      'Exzentrische Phase bewusst 3 Sekunden kontrolliert abbremsen.'
    ],
    mistakes: [
      'Abfälschen durch Schwung aus der Hüfte',
      'Unvollständige Streckung am unteren Punkt'
    ]
  },
  {
    id: 'bulgarian_split_squat',
    name: 'Bulgarian Split Squat (Dumbbell)',
    bodyPart: 'Legs',
    category: 'Dumbbell',
    primaryMuscle: 'Quadrizeps & Gluteus',
    secondaryMuscles: ['Beinbeuger', 'Adduktoren', 'Core'],
    motionType: 'squat',
    tempo: '3-1-1-0',
    defaultRestSeconds: 120,
    incrementKg: 2,
    isCompound: true,
    tips: [
      'Oberkörper leicht nach vorne neigen für mehr Gluteus-Fokus, aufrecht bleiben für mehr Quadrizeps.',
      'Vorderes Knie stabil über die zweite Zehe führen, Gewicht auf dem ganzen Vorderfuß.',
      'Hinteres Bein dient nur als Gleichgewichtsstütze, 85 % der Kraft kommt aus dem vorderen Bein.'
    ],
    mistakes: [
      'Zu schmaler Stand wie auf einem Seil (lieber hüftbreit)',
      'Abstoßen mit dem hinteren Fuß'
    ]
  },
  {
    id: 'cable_fly',
    name: 'Cable Fly (High-to-Low)',
    bodyPart: 'Chest',
    category: 'Cable',
    primaryMuscle: 'Untere & Mittlere Brust',
    secondaryMuscles: ['Vorderer Delta'],
    motionType: 'incline_press',
    tempo: '2-1-1-1',
    defaultRestSeconds: 90,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Ellbogen in einer festen, leichten Beugung einfrieren – die Bewegung kommt nur aus der Schulter.',
      'Stelle dir vor, einen großen Baumstamm zu umarmen, und führe die Hände vor der Hüfte zusammen.',
      'Brustkorb stolz herausstrecken, Schultern bleiben tief.'
    ],
    mistakes: [
      'Aus dem Fly eine Drückbewegung machen',
      'Schultern nach vorne einrollen'
    ]
  },
  {
    id: 'deadlift_barbell',
    name: 'Deadlift (Barbell)',
    bodyPart: 'Back',
    category: 'Barbell',
    primaryMuscle: 'Hintere Kette (Gluteus & Hamstrings)',
    secondaryMuscles: ['Rückenstrecker', 'Trapez', 'Unterarme', 'Quadrizeps'],
    motionType: 'deadlift',
    tempo: '2-1-1-0',
    defaultRestSeconds: 180,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Stange direkt über dem Mittelfuß (ca. 2,5 cm vor dem Schienbein) positionieren.',
      'Vor dem Zug "Slack" aus der Stange nehmen: Lats aktivieren ("Orangen in den Achseln zerquetschen").',
      'Boden mit den Beinen wegdrücken, bis die Stange am Knie ist, dann Hüfte kraftvoll nach vorne schließen.'
    ],
    mistakes: [
      'Mit rundem unteren Rücken anreißen',
      'Hüfte schießt zuerst hoch, Stange driftet vom Körper weg'
    ]
  },
  {
    id: 'dip_bodyweight',
    name: 'Dips (Chest / Triceps)',
    bodyPart: 'Chest',
    category: 'Bodyweight',
    primaryMuscle: 'Untere Brust & Trizeps',
    secondaryMuscles: ['Vorderer Delta'],
    motionType: 'bench_press',
    tempo: '3-1-1-0',
    defaultRestSeconds: 120,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Oberkörper leicht nach vorne lehnen für Brustfokus, aufrechter bleiben für maximalen Trizeps.',
      'Absenken bis die Schulter leicht unterhalb des Ellbogens ist, ohne Schmerzen im vorderen Schultergelenk.',
      'Schultern aktiv weg von den Ohren nach unten drücken.'
    ],
    mistakes: [
      'Einsinken zwischen die Schulterblätter',
      'Zu kurze Teilwiederholungen'
    ]
  },
  {
    id: 'face_pull_cable',
    name: 'Face Pull (Cable)',
    bodyPart: 'Shoulders',
    category: 'Cable',
    primaryMuscle: 'Hinterer Delta & Außenrotatoren',
    secondaryMuscles: ['Mittlerer Trapez', 'Rhomboiden'],
    motionType: 'row',
    tempo: '2-1-1-1',
    defaultRestSeconds: 75,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Seil im neutralen Griff fassen und Richtung Stirn/Ohren ziehen, während die Daumen nach hinten zeigen.',
      'Am Endpunkt eine "Double Biceps"-Position einnehmen und 1 Sekunde halten.',
      'Rumpf ruhig halten, nicht mit dem Körpergewicht nach hinten lehnen.'
    ],
    mistakes: [
      'Zu schweres Gewicht führt zu Schwung aus dem unteren Rücken',
      'Ellbogen hängen tiefer als die Handgelenke'
    ]
  },
  {
    id: 'flat_leg_raise',
    name: 'Flat Leg Raise',
    bodyPart: 'Core',
    category: 'Bodyweight',
    primaryMuscle: 'Untere Bauchmuskeln',
    secondaryMuscles: ['Hüftbeuger'],
    motionType: 'core_raise',
    tempo: '3-0-1-1',
    defaultRestSeconds: 75,
    incrementKg: 0,
    isCompound: false,
    tips: [
      'Unteren Rücken dauerhaft fest in die Matte/Bank drücken.',
      'Beine kontrolliert bis kurz über den Boden senken – nicht ablegen.',
      'Oben das Becken leicht von der Unterlage anrollen für volle Bauchkontraktion.'
    ],
    mistakes: [
      'Hohlkreuz beim Absenken der Beine',
      'Fersen auf den Boden fallen lassen'
    ]
  },
  {
    id: 'hammer_curl_dumbbell',
    name: 'Hammer Curl (Dumbbell)',
    bodyPart: 'Arms',
    category: 'Dumbbell',
    primaryMuscle: 'Brachialis & Brachioradialis',
    secondaryMuscles: ['Biceps Brachii'],
    motionType: 'curl',
    tempo: '2-0-1-1',
    defaultRestSeconds: 75,
    incrementKg: 1,
    isCompound: false,
    tips: [
      'Neutralen Griff (Daumen zeigt nach oben) über den gesamten Bewegungsradius halten.',
      'Ellbogen ruhig an der Hüfte verankern.',
      'Kontrolliert ablassen bis der Arm fast vollständig gestreckt ist.'
    ],
    mistakes: [
      'Schultern nach vorne ziehen beim Hochheben',
      'Schwung aus dem Rücken'
    ]
  },
  {
    id: 'hip_thrust_barbell',
    name: 'Hip Thrust (Barbell)',
    bodyPart: 'Legs',
    category: 'Barbell',
    primaryMuscle: 'Gluteus Maximus',
    secondaryMuscles: ['Beinbeuger', 'Core'],
    motionType: 'hip_thrust',
    tempo: '2-1-1-1',
    defaultRestSeconds: 150,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Schulterblattspitzen liegen auf der Bankkante, Kinn leicht zur Brust geneigt.',
      'Im obersten Punkt bilden Schienbeine einen 90-Grad-Winkel zum Boden.',
      'Oben das Becken aktiv einrollen und Gesäß maximal 1 Sekunde anspannen.'
    ],
    mistakes: [
      'In den unteren Rücken überstrecken statt aus der Hüfte zu strecken',
      'Füße zu nah oder zu weit von der Bank entfernt'
    ]
  },
  {
    id: 'incline_chest_press_machine',
    name: 'Incline Chest Press (Machine)',
    bodyPart: 'Chest',
    category: 'Machine',
    primaryMuscle: 'Obere Brust (Clavicular)',
    secondaryMuscles: ['Vorderer Delta', 'Trizeps'],
    motionType: 'incline_press',
    tempo: '3-1-1-0',
    defaultRestSeconds: 120,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Sitzhöhe so einstellen, dass die Griffe auf Höhe der oberen/mittleren Brust starten.',
      'Schulterblätter gegen das Rückenpolster fixieren, Brustkorb angehoben lassen.',
      'Vollen Stretch unten spüren, explosiv aber kontrolliert nach vorne drücken.'
    ],
    mistakes: [
      'Schultern wandern beim Drücken nach oben zu den Ohren',
      'Halbe Wiederholungen ohne Dehnung'
    ]
  },
  {
    id: 'incline_dumbbell_press',
    name: 'Incline Bench Press (Dumbbell)',
    bodyPart: 'Chest',
    category: 'Dumbbell',
    primaryMuscle: 'Obere Brust',
    secondaryMuscles: ['Vorderer Delta', 'Trizeps'],
    motionType: 'incline_press',
    tempo: '3-1-1-0',
    defaultRestSeconds: 120,
    incrementKg: 2,
    isCompound: true,
    tips: [
      'Bank auf 30 Grad einstellen (nicht zu steil, sonst übernimmt die Schulter).',
      'Ellbogen leicht nach innen rotiert führen und tief neben der oberen Brust dehnen.',
      'Hanteln oben nicht aneinanderschlagen – Spannung auf den Brustmuskeln halten.'
    ],
    mistakes: [
      'Bankwinkel über 45 Grad',
      'Handgelenke abknicken lassen'
    ]
  },
  {
    id: 'lat_pulldown_cable',
    name: 'Lat Pulldown (Cable)',
    bodyPart: 'Back',
    category: 'Cable',
    primaryMuscle: 'Latissimus Dorsi',
    secondaryMuscles: ['Bizeps', 'Hinterer Delta', 'Unterer Trapez'],
    motionType: 'pull_up',
    tempo: '2-1-1-1',
    defaultRestSeconds: 120,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Etwas breiter als schulterbreit greifen, Brust leicht nach oben zur Stange öffnen.',
      'Bewegung durch Herunterziehen der Schulterblätter einleiten, Ellbogen Richtung Hüfte führen.',
      'Oben die Arme komplett strecken, um den Latissimus voll zu dehnen.'
    ],
    mistakes: [
      'Zu weit nach hinten lehnen und Ruderbewegung imitieren',
      'Stange hinter den Nacken ziehen'
    ]
  },
  {
    id: 'leg_curl_machine',
    name: 'Seated Leg Curl (Machine)',
    bodyPart: 'Legs',
    category: 'Machine',
    primaryMuscle: 'Beinbeuger (Hamstrings)',
    secondaryMuscles: ['Waden'],
    motionType: 'leg_extension',
    tempo: '3-1-1-1',
    defaultRestSeconds: 90,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Oberschenkelpolster fest arretieren, Kniegelenk auf Höhe der Maschinenachse.',
      'Zehenspitzen leicht anziehen (Dorsalflexion) für maximale Aktivierung.',
      'Beine langsam und kontrolliert in die volle Streckung zurückführen.'
    ],
    mistakes: [
      'Hüfte hebt vom Sitz ab',
      'Gewicht nach der Kontraktion fallen lassen'
    ]
  },
  {
    id: 'leg_extension_machine',
    name: 'Leg Extension (Machine)',
    bodyPart: 'Legs',
    category: 'Machine',
    primaryMuscle: 'Quadrizeps',
    secondaryMuscles: ['Rectus Femoris'],
    motionType: 'leg_extension',
    tempo: '2-1-1-1',
    defaultRestSeconds: 90,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Knieachse exakt auf Höhe des Drehpunkts der Maschine ausrichten.',
      'An den seitlichen Griffen festhalten, um die Hüfte fest in den Sitz zu ziehen.',
      'Oben die Streckung kurz 1 Sekunde halten und Quadrizeps aktiv anspannen.'
    ],
    mistakes: [
      'Mit Schwung hochkicken',
      'Gesäß hebt vom Sitzpolster ab'
    ]
  },
  {
    id: 'leg_press_machine',
    name: 'Leg Press 45° (Machine)',
    bodyPart: 'Legs',
    category: 'Machine',
    primaryMuscle: 'Quadrizeps & Gluteus',
    secondaryMuscles: ['Adduktoren', 'Beinbeuger'],
    motionType: 'squat',
    tempo: '3-1-1-0',
    defaultRestSeconds: 150,
    incrementKg: 5,
    isCompound: true,
    tips: [
      'Füße schulterbreit auf der Platte abstellen; tieferer Stand = mehr Quadrizeps.',
      'Schlitten so tief senken, wie die Lendenwirbelsäule fest am Polster bleibt.',
      'Knie oben nicht vollständig durchdrücken ("Soft Lockout").'
    ],
    mistakes: [
      'Unterer Rücken hebt am tiefsten Punkt vom Polster ab',
      'Knie fallen nach innen (Valgus)'
    ]
  },
  {
    id: 'overhead_press_barbell',
    name: 'Overhead Press (Barbell)',
    bodyPart: 'Shoulders',
    category: 'Barbell',
    primaryMuscle: 'Vorderer & Seitlicher Delta',
    secondaryMuscles: ['Trizeps', 'Oberer Trapez', 'Core'],
    motionType: 'overhead_press',
    tempo: '2-1-1-0',
    defaultRestSeconds: 150,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Gesäß und Bauch maximal anspannen ("Ripcage down"), bevor die Stange sich bewegt.',
      'Stange in gerader Linie nah am Gesicht nach oben drücken; Kopf weicht leicht zurück.',
      'Sobald die Stange die Stirn passiert, Kopf wieder "durch das Fenster" nach vorne schieben.'
    ],
    mistakes: [
      'Starkes Hohlkreuz durch fehlende Rumpfspannung',
      'Ellbogen zeigen beim Start zu weit nach außen statt leicht vor die Stange'
    ]
  },
  {
    id: 'pull_up',
    name: 'Pull Up',
    bodyPart: 'Back',
    category: 'Bodyweight',
    primaryMuscle: 'Latissimus Dorsi',
    secondaryMuscles: ['Bizeps', 'Rhomboiden', 'Core'],
    motionType: 'pull_up',
    tempo: '2-1-1-1',
    defaultRestSeconds: 150,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Aus dem vollen Hang starten und zuerst die Schulterblätter nach unten ziehen.',
      'Brust Richtung Stange führen – nicht nur das Kinn über die Stange strecken.',
      'Beine ruhig und leicht vor dem Körper halten (Hollow Body) statt zu schwingen.'
    ],
    mistakes: [
      'Kipping/Schwung aus den Beinen',
      'Halber Bewegungsradius ohne volle Streckung unten'
    ]
  },
  {
    id: 'romanian_deadlift_barbell',
    name: 'Romanian Deadlift (Barbell)',
    bodyPart: 'Legs',
    category: 'Barbell',
    primaryMuscle: 'Beinbeuger & Gluteus',
    secondaryMuscles: ['Rückenstrecker', 'Unterarme'],
    motionType: 'deadlift',
    tempo: '3-1-1-0',
    defaultRestSeconds: 150,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Leichte Beugung in den Knien einfrieren – es ist ein reiner Hüftscharnier (Hip Hinge).',
      'Hüfte so weit wie möglich nach hinten schieben, Stange gleitet eng an den Oberschenkeln.',
      'Sobald die Hüfte nicht mehr weiter nach hinten wandert (meist knapp unter Knie), kraftvoll aufrichten.'
    ],
    mistakes: [
      'Zu tiefes Senken durch Einrunden des Rückens',
      'Stange entfernt sich von den Schienbeinen'
    ]
  },
  {
    id: 'seated_lateral_raises',
    name: 'Seated Lateral Raises (Dumbbell)',
    bodyPart: 'Shoulders',
    category: 'Dumbbell',
    primaryMuscle: 'Seitlicher Delta',
    secondaryMuscles: ['Oberer Trapez'],
    motionType: 'lateral_raise',
    tempo: '2-1-1-1',
    defaultRestSeconds: 75,
    incrementKg: 1,
    isCompound: false,
    tips: [
      'Im Sitzen fällt jeglicher Schwung aus den Beinen weg – wähle sauberes Gewicht.',
      'Hanteln leicht nach vorne und zur Seite im Scaption-Winkel (ca. 30°) anheben.',
      'Denke daran, die Hanteln weit von dir wegzuschieben, statt sie nur nach oben zu heben.'
    ],
    mistakes: [
      'Trapez hochziehen ("Shrugging")',
      'Ellbogen fallen unter die Handgelenke'
    ]
  },
  {
    id: 'seated_row_machine',
    name: 'Seated Row (Machine)',
    bodyPart: 'Back',
    category: 'Machine',
    primaryMuscle: 'Mittlerer Rücken & Latissimus',
    secondaryMuscles: ['Rhomboiden', 'Hinterer Delta', 'Bizeps'],
    motionType: 'row',
    tempo: '2-1-1-1',
    defaultRestSeconds: 120,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Brustpolster so einstellen, dass du in der Startposition eine volle Schulterblatt-Dehnung spürst.',
      'Ellbogen eng am Körper nach hinten ziehen und Schulterblätter am Endpunkt bewusst zusammenführen.',
      'Brustkontakt zum Polster die gesamte Zeit aufrechterhalten.'
    ],
    mistakes: [
      'Brust löst sich vom Polster durch Schwung',
      'Schultern nach oben ziehen'
    ]
  },
  {
    id: 'squat_barbell',
    name: 'Squat (Barbell)',
    bodyPart: 'Legs',
    category: 'Barbell',
    primaryMuscle: 'Quadrizeps & Gluteus',
    secondaryMuscles: ['Adduktoren', 'Rückenstrecker', 'Core'],
    motionType: 'squat',
    tempo: '3-1-1-0',
    defaultRestSeconds: 180,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Tiefen Atemzug in den Bauch nehmen (Bracing) und Rumpf wie ein Korsett anspannen.',
      'Knie und Hüfte gleichzeitig beugen; Knie folgen der Richtung der Zehenspitzen.',
      'Mindestens bis Oberschenkel parallel zum Boden senken und über die Fußmitte explodieren.'
    ],
    mistakes: [
      'Fersen heben vom Boden ab',
      'Knie knicken bei der Aufwärtsbewegung nach innen ein'
    ]
  },
  {
    id: 'standing_calf_raise_dumbbell',
    name: 'Standing Calf Raise (Dumbbell)',
    bodyPart: 'Legs',
    category: 'Dumbbell',
    primaryMuscle: 'Gastrocnemius (Waden)',
    secondaryMuscles: ['Soleus'],
    motionType: 'calf_raise',
    tempo: '2-2-1-1',
    defaultRestSeconds: 60,
    incrementKg: 2,
    isCompound: false,
    tips: [
      'Unteren Punkt 2 volle Sekunden in der Dehnung halten, um den Achillessehnen-Reflex auszuschalten.',
      'Maximal hoch auf die Großzehenballen drücken und oben 1 Sekunde anspannen.',
      'Knie nahezu gestreckt lassen, ohne zu federn.'
    ],
    mistakes: [
      'Schnelles Hüpfen ohne Pause unten',
      'Gewicht rollt auf die Fußaußenkante'
    ]
  },
  {
    id: 'strict_military_press_barbell',
    name: 'Strict Military Press (Barbell)',
    bodyPart: 'Shoulders',
    category: 'Barbell',
    primaryMuscle: 'Vorderer Delta',
    secondaryMuscles: ['Seitlicher Delta', 'Trizeps', 'Core'],
    motionType: 'overhead_press',
    tempo: '2-1-1-0',
    defaultRestSeconds: 150,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Fersen geschlossen oder hüftbreit, Beine komplett gestreckt – absolut kein Beinschwung.',
      'Unterarme stehen von der Seite betrachtet exakt senkrecht unter der Stange.',
      'Oben aktiv nach oben drücken ("Shrug at the top") für saubere Schultergesundheit.'
    ],
    mistakes: [
      'Leichtes Anbeugen der Knie (wird sonst zum Push Press)',
      'Abknickende Handgelenke nach hinten'
    ]
  },
  {
    id: 'triceps_extension_cable',
    name: 'Triceps Extension (Cable)',
    bodyPart: 'Arms',
    category: 'Cable',
    primaryMuscle: 'Trizeps (alle 3 Köpfe)',
    secondaryMuscles: ['Anconeus'],
    motionType: 'triceps_extension',
    tempo: '2-1-1-1',
    defaultRestSeconds: 75,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Oberarme leicht vor oder neben dem Oberkörper fixieren – Ellbogen bleiben wie angeschraubt.',
      'Am untersten Punkt die Hände leicht auseinanderziehen für maximale Kontraktion.',
      'Kontrolliert nach oben lassen bis der Unterarm den Bizeps berührt.'
    ],
    mistakes: [
      'Ellbogen wandern bei jeder Wiederholung vor und zurück',
      'Schultern nach vorne kippen und Körpergewicht einsetzen'
    ]
  },
  {
    id: 'triceps_pushdown_straight_bar',
    name: 'Triceps Pushdown (Cable - Straight Bar)',
    bodyPart: 'Arms',
    category: 'Cable',
    primaryMuscle: 'Trizeps (Lateraler & Medialer Kopf)',
    secondaryMuscles: ['Unterarme'],
    motionType: 'triceps_extension',
    tempo: '2-1-1-0',
    defaultRestSeconds: 75,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Gerade Stange schulterbreit im Obergriff fassen und Oberarme eng an den Rippen verankern.',
      'Oberkörper minimal nach vorne neigen, Stange kraftvoll bis in die volle Streckung nach unten drücken.',
      'Nur bis ca. 90 Grad Ellbogenbeugung hochkommen, um konstante Spannung zu halten.'
    ],
    mistakes: [
      'Schultern rollen nach vorne über die Stange',
      'Schwung aus dem Oberkörper einsetzen'
    ]
  },
  {
    id: 'skullcrusher_barbell_dumbbell',
    name: 'Skullcrusher (Barbell & Dumbbell)',
    bodyPart: 'Arms',
    category: 'Barbell',
    primaryMuscle: 'Trizeps (Langer Kopf)',
    secondaryMuscles: ['Unterarme', 'Anconeus'],
    motionType: 'triceps_extension',
    tempo: '3-1-1-0',
    defaultRestSeconds: 90,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Oberarme leicht nach hinten geneigt fixieren (ca. 10–15°), damit der lange Trizepskopf unter Dauerzug bleibt.',
      'Hantel bzw. Stange kontrolliert bis knapp hinter die Stirn absenken.',
      'Ellbogen bleiben schulterbreit und wandern während der Streckung nicht nach außen.'
    ],
    mistakes: [
      'Zu weites Abspreizen der Ellbogen nach außen',
      'Reines Senken auf die Stirn mit vertikalen Oberarmen (nimmt Spannung oben weg)'
    ]
  },
  {
    id: 'shrug_dumbbell',
    name: 'Shrug (Dumbbell)',
    bodyPart: 'Shoulders',
    category: 'Dumbbell',
    primaryMuscle: 'Oberer Trapez (Trapezius)',
    secondaryMuscles: ['Unterarme', 'Schulterblatt-Heber'],
    motionType: 'deadlift',
    tempo: '2-1-1-1',
    defaultRestSeconds: 75,
    incrementKg: 2,
    isCompound: false,
    tips: [
      'Hanteln seitlich neben den Oberschenkeln halten, Brust stolz aufrichten und Nacken neutral lassen.',
      'Schultern gerade nach oben Richtung Ohren ziehen und am Peak 1 volle Sekunde halten.',
      'Kontrolliert in den tiefsten Stretch absenken ohne die Schultern nach vorne zu rollen.'
    ],
    mistakes: [
      'Kreisende Bewegung der Schultern (unnötige Belastung der Rotatorenmanschette)',
      'Beugen der Arme aus dem Bizeps'
    ]
  },
  {
    id: 'seated_biceps_curls',
    name: 'Seated Biceps Curls (Dumbbell)',
    bodyPart: 'Arms',
    category: 'Dumbbell',
    primaryMuscle: 'Biceps Brachii',
    secondaryMuscles: ['Brachialis', 'Unterarme'],
    motionType: 'curl',
    tempo: '3-0-1-1',
    defaultRestSeconds: 90,
    incrementKg: 1,
    isCompound: false,
    tips: [
      'Aufrecht oder leicht angelehnt (45°–60°) sitzen, um jeglichen Hüftschwung auszuschließen.',
      'Schultern nach hinten-unten an das Polster ziehen, Oberarme bleiben senkrecht fixiert.',
      'Beim Hochführen die kleinen Finger leicht nach außen drehen (Supination).'
    ],
    mistakes: [
      'Vorschieben der Ellbogen zu Beginn der Bewegung',
      'Abkürzen der unteren Dehnungsphase'
    ]
  },
  {
    id: 'preacher_curls',
    name: 'Preacher Curls',
    bodyPart: 'Arms',
    category: 'Barbell',
    primaryMuscle: 'Biceps Brachii (Kurzer Kopf) & Brachialis',
    secondaryMuscles: ['Unterarme'],
    motionType: 'curl',
    tempo: '3-1-1-1',
    defaultRestSeconds: 90,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Achseln bündig über die Polsterkante legen, Rückseite der Oberarme liegt komplett auf.',
      'Kontrolliert fast bis zur vollen Streckung absenken – unten nie ruckartig fallen lassen.',
      'Handgelenke gerade halten und Bizeps im oberen Drittel sauber anspannen.'
    ],
    mistakes: [
      'Schultern heben beim Curlen vom Polster ab',
      'Durchschlagen der Ellbogen am untersten Punkt'
    ]
  },
  {
    id: 'reverse_fly',
    name: 'Reverse Fly',
    bodyPart: 'Shoulders',
    category: 'Machine',
    primaryMuscle: 'Hinterer Delta (Posterior Deltoid)',
    secondaryMuscles: ['Rhomboiden', 'Mittlerer Trapez'],
    motionType: 'row',
    tempo: '2-1-1-1',
    defaultRestSeconds: 75,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Brust fest ans Polster drücken oder Oberkörper stabil vorbeugen; Bewegung weit nach außen denken.',
      'Ellbogen bleiben leicht gebeugt und auf Schulterhöhe – nicht die Schulterblätter verkrampft zusammenpressen.',
      'Langsam in den vorderen Stretch zurückführen.'
    ],
    mistakes: [
      'Zu viel Gewicht und Ziehen über den Trapez statt den hinteren Delta',
      'Schwungholendes Zurückreißen mit dem Oberkörper'
    ]
  },
  {
    id: 'lat_pullover',
    name: 'Lat Pullover',
    bodyPart: 'Back',
    category: 'Cable',
    primaryMuscle: 'Latissimus Dorsi',
    secondaryMuscles: ['Teres Major', 'Trizeps (Langer Kopf)', 'Core'],
    motionType: 'pull_up',
    tempo: '3-1-1-0',
    defaultRestSeconds: 90,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Oberkörper leicht vorbeugen, Bauch anspannen und Arme mit minimaler fester Ellbogenbeugung führen.',
      'Stange oder Seil in einem weiten Bogen Richtung Oberschenkel ziehen – Ellbogen nach unten/hinten denken.',
      'Oben einen tiefen Stretch im Latissimus spüren ohne die Schultern hochzuziehen.'
    ],
    mistakes: [
      'Zu starkes Beugen und Strecken der Ellbogen (wird zum Trizepsdrücken)',
      'Hohlkreuz durch fehlende Rumpfspannung'
    ]
  },
  {
    id: 'chest_fly_butterfly',
    name: 'Chest Fly (Butterfly)',
    bodyPart: 'Chest',
    category: 'Machine',
    primaryMuscle: 'Pectoralis Major',
    secondaryMuscles: ['Vorderer Delta'],
    motionType: 'incline_press',
    tempo: '2-1-1-1',
    defaultRestSeconds: 90,
    incrementKg: 2.5,
    isCompound: false,
    tips: [
      'Sitz so einstellen, dass die Griffe auf Höhe der mittleren Brust liegen.',
      'Schulterblätter am Polster verankern, Brust anheben und Ellbogen vor dem Körper zusammenführen.',
      'Im Stretch öffnen nur so weit, wie die Schultern hinten stabil bleiben.'
    ],
    mistakes: [
      'Schultern rollen am Endpunkt nach vorne ein',
      'Zu weites Überdehnen hinter der Körperebene'
    ]
  },
  {
    id: 'incline_bench_press_barbell',
    name: 'Incline Bench Press (Barbell)',
    bodyPart: 'Chest',
    category: 'Barbell',
    primaryMuscle: 'Obere Brust (Clavicular)',
    secondaryMuscles: ['Vorderer Delta', 'Trizeps'],
    motionType: 'incline_press',
    tempo: '3-1-1-0',
    defaultRestSeconds: 150,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Schrägbank auf ca. 30° einstellen, Schulterblätter zusammenziehen und Füße fest verankern.',
      'Stange kontrolliert zum oberen Brustbein knapp unter dem Schlüsselbein absenken.',
      'Ellbogen im ca. 45°-Winkel halten und gerade nach oben über die Schultern drücken.'
    ],
    mistakes: [
      'Zu steiler Bankwinkel (45°+), wodurch die vordere Schulter dominiert',
      'Gesäß hebt beim Drücken von der Bank ab'
    ]
  },
  {
    id: 'chest_press_machine',
    name: 'Chest Press',
    bodyPart: 'Chest',
    category: 'Machine',
    primaryMuscle: 'Pectoralis Major',
    secondaryMuscles: ['Vorderer Delta', 'Trizeps'],
    motionType: 'bench_press',
    tempo: '3-1-1-0',
    defaultRestSeconds: 120,
    incrementKg: 2.5,
    isCompound: true,
    tips: [
      'Sitzhöhe so wählen, dass die Griffe mittig auf Brusthöhe stehen.',
      'Schultern tief und hinten am Rückenpolster halten; Ellbogen leicht unter Schulterhöhe führen.',
      'Kontrolliert in die tiefe Brustdehnung zurückgehen und kraftvoll nach vorne drücken.'
    ],
    mistakes: [
      'Schultern schieben am Ende der Bewegung nach vorne vom Polster weg',
      'Ellbogen auf 90° Schulterhöhe anheben'
    ]
  }
];

export interface StarterTemplateSeed {
  name: string;
  folder: string;
  exercises: TemplateExercise[];
}

export const STARTER_TEMPLATES: StarterTemplateSeed[] = [
  {
    name: 'FB (A)',
    folder: 'My Templates',
    exercises: [
      { exerciseId: 'incline_chest_press_machine', exerciseName: 'Incline Chest Press (Machine)', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 120 },
      { exerciseId: 'seated_row_machine', exerciseName: 'Seated Row (Machine)', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 120 },
      { exerciseId: 'squat_barbell', exerciseName: 'Squat (Barbell)', targetSets: 3, targetRepsMin: 6, targetRepsMax: 10, restSeconds: 180 },
      { exerciseId: 'triceps_extension_cable', exerciseName: 'Triceps Extension (Cable)', targetSets: 3, targetRepsMin: 10, targetRepsMax: 14, restSeconds: 90 },
    ],
  },
  {
    name: 'FB',
    folder: 'My Templates',
    exercises: [
      { exerciseId: 'bench_press_barbell', exerciseName: 'Bench Press (Barbell)', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 150 },
      { exerciseId: 'leg_extension_machine', exerciseName: 'Leg Extension (Machine)', targetSets: 3, targetRepsMin: 10, targetRepsMax: 15, restSeconds: 90 },
      { exerciseId: 'seated_lateral_raises', exerciseName: 'Seated Lateral Raises (Dumbbell)', targetSets: 3, targetRepsMin: 12, targetRepsMax: 16, restSeconds: 75 },
      { exerciseId: 'pull_up', exerciseName: 'Pull Up', targetSets: 3, targetRepsMin: 6, targetRepsMax: 10, restSeconds: 120 },
    ],
  },
  {
    name: 'FB (C)',
    folder: 'My Templates',
    exercises: [
      { exerciseId: 'strict_military_press_barbell', exerciseName: 'Strict Military Press (Barbell)', targetSets: 3, targetRepsMin: 6, targetRepsMax: 10, restSeconds: 150 },
      { exerciseId: 'bent_over_row_dumbbell', exerciseName: 'Bent Over One Arm Row (Dumbbell)', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 90 },
      { exerciseId: 'hip_thrust_barbell', exerciseName: 'Hip Thrust (Barbell)', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 150 },
      { exerciseId: 'leg_extension_machine', exerciseName: 'Leg Extension (Machine)', targetSets: 3, targetRepsMin: 10, targetRepsMax: 15, restSeconds: 90 },
    ],
  },
  {
    name: 'Strong 5x5 - Workout B',
    folder: 'Example Templates',
    exercises: [
      { exerciseId: 'squat_barbell', exerciseName: 'Squat (Barbell)', targetSets: 5, targetRepsMin: 5, targetRepsMax: 5, restSeconds: 180 },
      { exerciseId: 'overhead_press_barbell', exerciseName: 'Overhead Press (Barbell)', targetSets: 5, targetRepsMin: 5, targetRepsMax: 5, restSeconds: 150 },
      { exerciseId: 'deadlift_barbell', exerciseName: 'Deadlift (Barbell)', targetSets: 1, targetRepsMin: 5, targetRepsMax: 5, restSeconds: 180 },
    ],
  },
  {
    name: 'Legs',
    folder: 'Example Templates',
    exercises: [
      { exerciseId: 'squat_barbell', exerciseName: 'Squat (Barbell)', targetSets: 3, targetRepsMin: 6, targetRepsMax: 10, restSeconds: 180 },
      { exerciseId: 'leg_extension_machine', exerciseName: 'Leg Extension (Machine)', targetSets: 3, targetRepsMin: 10, targetRepsMax: 15, restSeconds: 90 },
      { exerciseId: 'flat_leg_raise', exerciseName: 'Flat Leg Raise', targetSets: 3, targetRepsMin: 12, targetRepsMax: 18, restSeconds: 75 },
      { exerciseId: 'standing_calf_raise_dumbbell', exerciseName: 'Standing Calf Raise (Dumbbell)', targetSets: 3, targetRepsMin: 12, targetRepsMax: 16, restSeconds: 60 },
    ],
  },
  {
    name: 'Ganzkörper (Full Body)',
    folder: 'Example Templates',
    exercises: [
      { exerciseId: 'squat_barbell', exerciseName: 'Squat (Barbell)', targetSets: 3, targetRepsMin: 6, targetRepsMax: 10, restSeconds: 180 },
      { exerciseId: 'bench_press_barbell', exerciseName: 'Bench Press (Barbell)', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 150 },
      { exerciseId: 'lat_pulldown_cable', exerciseName: 'Lat Pulldown (Cable)', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 120 },
      { exerciseId: 'overhead_press_barbell', exerciseName: 'Overhead Press (Barbell)', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 120 },
      { exerciseId: 'romanian_deadlift_barbell', exerciseName: 'Romanian Deadlift (Barbell)', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 150 },
      { exerciseId: 'ab_wheel', exerciseName: 'Ab Wheel', targetSets: 3, targetRepsMin: 10, targetRepsMax: 15, restSeconds: 90 },
    ],
  },
];
