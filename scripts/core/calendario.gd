class_name Calendario
## --------------------------- CALENDARIO ---------------------------
## El año de la partida (v0.5.0): 52 semanas de 7 días y una semana 53 de un solo día, el 365. Cada semana es un capítulo.
## Aquí solo hay cuentas con el número de día (los días se cuentan desde 1 y siguen de un año a otro: el 366 es el primero
## del año 2): ninguna función toca el estado ni el azar. Las cifras salen de CONFIG.calendario y CONFIG.estaciones.
## Igual que src/core/calendario.ts del núcleo web.
##
## Una estación es "primavera", "verano", "otono" o "invierno". Una fecha es un Dictionary con las claves de la interfaz
## Fecha de TypeScript, en su orden: { anio, semana, diaSemana, estacion }.


## El día dentro de su año, contando desde 0 (0–364). Antes del primer amanecer (día 0) vale lo que el día 1.
static func delAnio(dia: int) -> int:
	return (maxi(1, dia) - 1) % Config.CONFIG.calendario.diasPorAnio


## El primer día del año al que pertenece un día.
static func inicioDelAnio(dia: int) -> int:
	return maxi(1, dia) - delAnio(dia)


## Año (desde 1), semana dentro del año (1–53), día de la semana (1–7; el día 365 es la semana 53, día 1) y estación.
static func fecha(dia: int) -> Dictionary:
	var K: Dictionary = Config.CONFIG.calendario
	var d := delAnio(dia)
	var semana := int(floorf(Js.div(d, K.diasPorSemana))) + 1
	var estacion := "invierno"
	for e: String in K.estaciones:   # sin cortar al encontrarla, como el original: si dos se solaparan, valdría la última
		if semana >= K.estaciones[e][0] and semana <= K.estaciones[e][1]:
			estacion = e
	return { "anio": int(floorf(Js.div(maxi(1, dia) - 1, K.diasPorAnio))) + 1, "semana": semana, "diaSemana": d % K.diasPorSemana + 1, "estacion": estacion }


## El día en que le toca llegar al barco de la semana de ese día: su día 7 (en la semana 53, que solo tiene un día, el 365).
static func diaDelBarco(dia: int) -> int:
	var K: Dictionary = Config.CONFIG.calendario
	return inicioDelAnio(dia) + mini(fecha(dia).semana * K.diasPorSemana, K.diasPorAnio) - 1


## Lo que vale en una estación la probabilidad de lluvia, o el multiplicador del agua, de la pesca o de las bayas.
## (que: "lluvia", "agua", "pesca" o "bayas".)
static func factorEstacion(e: String, que: String) -> float:
	return float(Config.CONFIG.estaciones[e][que])


## ¿Es el último día de un año (el 365, el 730…)?
static func esFinDeAnio(dia: int) -> bool:
	return dia >= 1 and dia % Config.CONFIG.calendario.diasPorAnio == 0
