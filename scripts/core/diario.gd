class_name Diario
## ----------------------------- DIARIO -----------------------------
## Escribir en el diario de la partida y dar forma a lo que se escribe (listas de nombres, cifras, cartuchos, chelines).
## Igual que src/core/diario.ts del núcleo web. Los números que van a un texto pasan siempre por Js.texto (un 3.0 se
## escribe «3», como en JavaScript).


## Escribe una línea en el diario (S.registro, que solo guarda las últimas) y en el informe del momento (S.informe).
## clase: 'malo', 'bueno', 'evento', 'moral', 'clima', 'noche' o nada ('').
static func decir(S: Dictionary, texto: String, clase: Variant = null) -> void:
	if S.get("mudo"):
		return
	var e := { "d": S.dia, "t": texto, "c": clase if clase else "" }
	S.registro.append(e)
	if S.registro.size() > Config.CONFIG.limites.registro:
		S.registro.pop_front()
	S.informe.append(e)   # la misma línea (el mismo diccionario) que en el registro, como en el original


static func lista(nombres: Array) -> String:
	if nombres.size() <= 1:
		return "".join(PackedStringArray(nombres))
	return ", ".join(PackedStringArray(nombres.slice(0, -1))) + yNombre(nombres[-1])


## « y Marta» / « e Inés»: la conjunción correcta delante de un nombre.
## En el original es la expresión regular /^(hi|i|í)/i: el nombre empieza por «i» o por «í», o por «hi», en mayúsculas o
## en minúsculas. Se miran las letras una a una (to_lower de Godot convertiría también otras, como la «İ» turca).
static func yNombre(n: String) -> String:
	var primera := n.substr(0, 1)
	var con_e: bool = primera in ["i", "I", "í", "Í"] or (primera in ["h", "H"] and n.substr(1, 1) in ["i", "I"])
	return (" e " if con_e else " y ") + n


## «+5» / «−5» (con el signo menos tipográfico).
static func sig(n: Variant) -> String:
	return ("−" + Js.texto(abs(n))) if n < 0 else ("+" + Js.texto(n))


## «25 %»
static func pct(x: Variant) -> String:
	return Js.texto(Js.round(x * 100)) + " %"


## «1,5»: el número (o el texto) con coma en lugar del primer punto.
static func coma(x: Variant) -> String:
	var t := Js.texto(x)
	var punto := t.find(".")
	return t if punto < 0 else t.substr(0, punto) + "," + t.substr(punto + 1)


## Balas (v0.4.5): gasto al azar de un uso, gasto medio (para previsiones, sin tocar el azar) y conversión de «unidades» a balas.
static func gastoBalas(S: Dictionary) -> int:
	return Azar.rInt(S, Config.CONFIG.balas.gastoMin, Config.CONFIG.balas.gastoMax)


static func balasMedia() -> float:
	return Js.div(Config.CONFIG.balas.gastoMin + Config.CONFIG.balas.gastoMax, 2)


static func enBalas(recurso: String, n: Variant) -> Variant:
	return n * Config.CONFIG.balas.porUnidad if recurso == "municion" else n


## «30 cartuchos» / «3 de materiales» / «2 de carbón». En pantalla, las balas de S.municion se llaman cartuchos.
static func cuanto(recurso: String, n: Variant) -> String:
	if recurso == "municion":
		return Js.texto(n) + " " + ("cartucho" if n == 1 else "cartuchos")
	return Js.texto(n) + " de " + Textos.RECURSO[recurso]


## «30 chelines» / «1 chelín»: una cantidad de S.dinero con el nombre de la moneda.
static func chelines(n: Variant) -> String:
	return Js.texto(n) + " " + ("chelín" if n == 1 else "chelines")
