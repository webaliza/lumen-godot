class_name Azar
## ------------------------------ AZAR ------------------------------
## El generador de la partida (su estado vive en S.rng) y las tiradas que salen de él.
## Igual que src/core/azar.ts del núcleo web: mismos nombres, mismas cuentas y las mismas tiradas con la misma semilla.

## Generador inyectado con usarRng (un Callable que devuelve [0,1)), o null.
static var RNG_INYECTADO: Variant = null


## Permite inyectar un generador propio (función que devuelve [0,1)). null = mulberry32 con semilla en el estado.
static func usarRng(fn: Variant = null) -> void:
	RNG_INYECTADO = fn if fn is Callable else null


static func mulberry32(semilla: int) -> Callable:
	var a := [Js.u32(semilla)]   # en una lista, para que la función de dentro pueda cambiarlo de una llamada a otra
	return func() -> float:
		a[0] = Js.i32(a[0] + 0x6D2B79F5)
		return _mezclar(a[0])


## mulberry32 cuyo estado vive en S.rng (así la partida guardada es reproducible).
## S.rng queda siempre como entero de 32 bits con signo, igual que en JavaScript (el «| 0»).
static func rand(S: Dictionary) -> float:
	if RNG_INYECTADO != null:
		return RNG_INYECTADO.call()
	S.rng = Js.i32(int(S.rng) + 0x6D2B79F5)
	return _mezclar(S.rng)


## La segunda mitad de mulberry32: del estado (32 bits con signo) a la tirada en [0,1).
static func _mezclar(a: int) -> float:
	var t := a
	t = Js.imul(t ^ (Js.u32(t) >> 15), t | 1)
	t ^= t + Js.imul(t ^ (Js.u32(t) >> 7), t | 61)
	return float(Js.u32(t ^ (Js.u32(t) >> 14))) / 4294967296.0


static func clamp(v: Variant, a: Variant, b: Variant) -> Variant:
	return max(a, min(b, v))


static func rInt(S: Dictionary, a: Variant, b: Variant) -> Variant:
	return a + int(floorf(rand(S) * (b - a + 1)))


static func pick(S: Dictionary, arr: Array) -> Variant:
	var i := int(floorf(rand(S) * arr.size()))
	return arr[i] if i < arr.size() else null   # de una lista vacía, JavaScript devuelve undefined (después de tirar)


static func chance(S: Dictionary, p: float) -> bool:
	return rand(S) < p


static func redondeoAzar(S: Dictionary, x: Variant) -> int:
	var v := float(x)
	var b := floorf(v)
	return int(b) + (1 if chance(S, v - b) else 0)


static func elegirPonderado(S: Dictionary, pesos: Array) -> int:
	var total := 0.0
	for p: Variant in pesos:
		total += p
	var x := rand(S) * total
	for i in pesos.size():
		x -= pesos[i]
		if x < 0:
			return i
	return pesos.size() - 1
