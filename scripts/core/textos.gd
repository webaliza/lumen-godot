class_name Textos
## ---------------------------- TEXTOS ------------------------------
## Nombres, etiquetas y frases fijas. Igual que src/core/textos.ts del núcleo web: las mismas tablas, con las claves en el
## mismo orden y los textos carácter a carácter (lo prueba pruebas/pruebas.gd contra el núcleo web compilado).
##
## Las tablas son «const» (Godot no deja cambiarlas, y el núcleo solo las lee), menos EXPERIENCIAS, que lleva funciones.

const NOMBRES := {
	"f": ["Marta", "Lucía", "Carmen", "Inés", "Rosa", "Elena", "Pilar", "Nuria", "Sofía", "Aurora", "Teresa", "Julia", "Irene", "Adela", "Candela", "Olalla", "Remedios", "Blanca", "Begoña", "Amparo"],
	"m": ["Andrés", "Mateo", "Tomás", "Julián", "Ramón", "Íñigo", "Hugo", "Gabriel", "Vicente", "Samuel", "Fermín", "Joaquín", "Lázaro", "Simón", "Damián", "Elías", "Anselmo", "Bruno", "Ginés", "Nicolás"]
}
const NINO := { "f": "Niña", "m": "Niño" }
## pasado: una función que recibe al refugiado y devuelve la frase (un Callable: se llama con .call(r)).
static var EXPERIENCIAS: Dictionary = {
	"pescador":    { "f": "Pescadora",   "m": "Pescador",    "pasado": func(_r: Dictionary) -> String: return "Dice que pasó media vida en un palangrero y que el mar no le debe nada." },
	"cazador":     { "f": "Cazadora",    "m": "Cazador",     "pasado": func(_r: Dictionary) -> String: return "Dice que cazaba jabalíes en el monte, antes de que el monte fuera de ellos." },
	"recolector":  { "f": "Recolectora", "m": "Recolector",  "pasado": func(_r: Dictionary) -> String: return "Dice que conoce cada zarza y cada seta de esta costa." },
	"medico":      { "f": "Médica",      "m": "Médico",      "pasado": func(r: Dictionary) -> String: return "Dice que fue médic" + ao(r) + " de urgencias en el hospital de la capital." },
	"enfermero":   { "f": "Enfermera",   "m": "Enfermero",   "pasado": func(r: Dictionary) -> String: return "Dice que fue enfermer" + ao(r) + " en el hospital comarcal, hasta que hubo que cerrarlo por dentro." },
	"combatiente": { "f": "Combatiente", "m": "Combatiente", "pasado": func(_r: Dictionary) -> String: return "Dice que estuvo en el ejército. No dice hasta cuándo." },
	"chatarrero":  { "f": "Chatarrera",  "m": "Chatarrero",  "pasado": func(_r: Dictionary) -> String: return "Dice que vivía de desguazar coches y que sabe dónde mirar." },
	"carpintero":  { "f": "Carpintera",  "m": "Carpintero",  "pasado": func(_r: Dictionary) -> String: return "Dice que hacía barcas de madera con su padre." },
	"comico":      { "f": "Cómica",      "m": "Cómico",      "pasado": func(_r: Dictionary) -> String: return "Dice que hacía monólogos en bares. Nadie se ríe, todavía." },
	"mecanico":    { "f": "Mecánica",    "m": "Mecánico",    "pasado": func(_r: Dictionary) -> String: return "Dice que arreglaba motores de barco en el puerto." },
	"cocinero":    { "f": "Cocinera",    "m": "Cocinero",    "pasado": func(_r: Dictionary) -> String: return "Dice que llevaba la cocina de una fonda de carretera." },
	"ninguna":     { "f": "Sin experiencia", "m": "Sin experiencia", "pasado": func(_r: Dictionary) -> String: return "Dice que trabajaba en una oficina. Que aprende rápido." }
}
const TAREAS := { "defender": "Defender", "pescar": "Pescar", "agua": "Recoger agua", "bayas": "Recolectar bayas", "rebuscar": "Rebuscar en tierra", "reparar": "Reparar", "descansar": "Descansar",
		"cazar": "Cazar", "curar": "Curar heridos", "curarse": "Curarse", "reforzar": "Reforzar vallas", "animar": "Animar", "lampara": "Mantener la lámpara", "cocinar": "Cocinar" }

## Los nombres que ve quien juega (fase 1b): el combustible es carbón, la munición son cartuchos y el dinero, chelines.
## Los campos del estado y las claves de CONFIG conservan los suyos.
const RECURSO := { "combustible": "carbón", "comida": "comida", "agua": "agua", "municion": "cartuchos", "materiales": "materiales", "medicinas": "medicinas", "dinero": "chelines" }
const ESTRUCTURA := { "vallas": "las vallas", "puertas": "las puertas", "torre": "la torre" }
const EXCUSAS := ["un clavo oxidado", "un cristal roto", "un anzuelo", "una caída en las rocas", "el alambre de espino", "la hélice de una barca", "una lata mal abierta", "un perro, hace semanas"]
const ZONAS := ["el antebrazo", "la mano", "el hombro", "la pantorrilla", "el costado", "la muñeca"]
const SECRETOS := [
	"Daba clase en un pueblo que ya no existe.",
	"Dejó a su hermano en la carretera. No frenó.",
	"Guarda la llave de una casa a la que no va a volver.",
	"No sabe nadar. Nunca lo ha dicho cerca de un barco.",
	"Cuenta los cartuchos en voz baja antes de dormir.",
	"Lleva una foto doblada en cuatro. No la enseña.",
	"Robó la barca con la que llegó. Su dueño gritaba desde la orilla.",
	"Reza, pero ya no sabe a quién.",
	"Canta bajito cuando cree que nadie escucha.",
	"Lleva tres noches soñando con tierra firme. Se despierta llorando.",
	"Mató a alguien que todavía hablaba.",
	"Escribió una carta para alguien del barco. No se atreve a entregarla.",
	"Tuvo un perro hasta hace un mes. No cuenta cómo acabó.",
	"Dice que oye campanas cuando sopla el viento de tierra."
]
const SECRETOS_NINO := [
	"Pregunta cuándo vuelve su madre. Ya no espera respuesta.",
	"Guarda pan debajo de la almohada, por si acaso.",
	"Ha puesto nombre a todas las gaviotas del faro.",
	"No habla de lo que vio en el puente."
]
## Estaciones (v0.5.0): su nombre y cómo se anuncia en el parte de la mañana el día en que empieza. Lo que cambia en los
## recursos lo añade el parte con las cifras de CONFIG.estaciones (dia.ts), para que el texto nunca diga otra cosa.
const ESTACION := { "primavera": "primavera", "verano": "verano", "otono": "otoño", "invierno": "invierno" }
const EMPIEZA_ESTACION := {
	"primavera": "Empieza la primavera: vuelven las lluvias y el monte reverdece.",
	"verano":    "Empieza el verano: los pozos bajan y apenas llueve.",
	"otono":     "Empieza el otoño: vuelven las lluvias y los días se acortan.",
	"invierno":  "Empieza el invierno: hiela en el aljibe, el mar se cierra y llueve poco."
}
const CLIMA := {
	"seco": [
		"Mar en calma y cielo limpio. Esta noche bastará poca luz.",
		"Marejada y algo de bruma. Los barcos querrán luz Media.",
		"Mar gruesa, bruma cerrada. Pedirán luz Alta.",
		"Cerrazón: no se ve la costa. Solo la Máxima sirve de algo."
	],
	"lluvia": [
		"Mar en calma bajo una lluvia fina. Esta noche bastará poca luz. Hoy recoger agua rinde el doble.",
		"Marejada y chubascos que van y vienen. Los barcos querrán luz Media. Mientras llueva, recoger agua rinde el doble.",
		"Mar gruesa y lluvia racheada. Pedirán luz Alta. Al menos, recoger agua hoy rinde el doble.",
		"Cerrazón y aguacero: no se ve la costa. Solo la Máxima sirve de algo. Al menos, hoy recoger agua rinde el doble."
	]
}


## Terminaciones de género («herid» + ao(r), le(r) + « tumbó»). Viven aquí porque las usan las frases de EXPERIENCIAS.
static func ao(r: Dictionary) -> String:
	return "a" if r.g == "f" else "o"


static func le(r: Dictionary) -> String:
	return "la" if r.g == "f" else "lo"
