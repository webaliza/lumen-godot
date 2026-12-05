# Fallos heredados

Fallos del núcleo original que se conservan **a propósito** al pasarlo a Godot (fase G0).

La G0 no cambia ninguna regla, cifra ni texto: el núcleo en GDScript tiene que comportarse exactamente igual que el núcleo
web (`referencia/lumen-core-web-final.cjs`, compilado del repo web en `485c431`, etiqueta `web-final`, versión 0.5.1), y eso
es lo que comprueba `tools/comparar-godot.cjs`. Por eso, si al portar el código aparece un fallo del original, no se arregla
aquí: se copia tal cual y se apunta en esta lista, para decidir después qué se hace con él.

Cada entrada dice: dónde está (función y archivo del núcleo web), qué pasa, cómo se reproduce y por qué se deja.

## Lo que venía del repo web

Este archivo continúa el `docs/fallos-heredados.md` del repo web, que decía:

> Fallos del `lumen.html` original (v0.4.6) que se conservan **a propósito** durante la fase 0 (migración a TypeScript + Vite).
>
> La fase 0 no cambia ninguna regla, cifra ni texto: la versión nueva tiene que comportarse exactamente igual que la referencia
> (`referencia/lumen-v0.4.6.html`), y eso es lo que comprueba `tools/comparar.cjs`. Por eso, si al portar el código aparece un
> fallo del original, no se arregla aquí: se copia tal cual y se apunta en esta lista, para decidir después de la migración qué
> se hace con él.
>
> Cada entrada dice: dónde está (función y línea de la referencia), qué pasa, cómo se reproduce y por qué se deja.
>
> ## Lista
>
> _Ninguno por ahora._

## Excepciones del núcleo web

GDScript no tiene excepciones (`try`), así que antes de portar nada se ha medido si el núcleo web lanza alguna en las
partidas del comparador. Si lanzara, el comparador de Godot exigiría que el servidor del núcleo respondiera
`{"error": true}` en esa misma llamada.

**Medido el 2026-12-04** (tarea 1 de la G0), con el núcleo web contra sí mismo y una copia de `tools/comparar.cjs` del repo
web que cuenta las llamadas que devuelven `{excepcion}`:

```
node <copia de comparar.cjs> referencia/lumen-core-web-final.cjs referencia/lumen-core-web-final.cjs
```

- Llamadas comparadas: 90.007 (bloque A: 86.222 en 200 partidas; B: 708; C: 159; D: 2.914). Sale con 0.
- **Llamadas que devuelven `{excepcion}`: 0.** Ninguna función lanza nada en ningún bloque.

Como no hay ninguna, el comparador no espera ningún `{"error": true}`: cualquier error de Godot durante una llamada es una
diferencia. (El mecanismo está puesto por si alguna vez hiciera falta: a una excepción de A le corresponde un
`{"error": true}` de B, y al revés.)

**Al cerrar la G0** (tarea 6, 2026-12-04), con el núcleo portado entero: `node tools/comparar-godot.cjs --semillas 200`
pasa sus cinco bloques (0, A, R, B y D) sin que el núcleo web lance una sola excepción ni Godot dé un solo error.

**En la revisión final de la G0** (2026-12-05), con un bloque más (G: partidas guardadas y vueltas a cargar después de
cada llamada): seis bloques, 101.051 llamadas, y lo mismo: ni una excepción del núcleo web ni un error de Godot.

## Lista

### 1. `yNombre` (diario.ts): «e» delante de «hie…» e «y» delante de «hí…»

- **Dónde:** `yNombre(n)`, en `src/core/diario.ts` (la usa `lista`): `/^(hi|i|í)/i.test(n) ? ' e ' : ' y '`.
- **Qué pasa:** la conjunción sale «e» si el nombre empieza por «i», «í» o «hi», sin mirar más. En castellano, delante de
  «hie…» va «y» (la «i» ahí no suena como vocal) y delante de «hí…», «e»; la función da lo contrario en los dos casos.
- **Cómo se reproduce:** `lista(['Marta', 'Hierro'])` → «Marta e Hierro»; `lista(['Marta', 'Hípica'])` → «Marta y Hípica».
- **Por qué se deja:** hoy no se ve nunca (ningún nombre de `NOMBRES` empieza por «Hie» ni por «Hí»: solo pasan por ahí
  Inés, Irene, Íñigo y Hugo), y la G0 no cambia ningún texto. `Diario.yNombre` hace lo mismo que el original, letra a
  letra (lo prueba `pruebas/pruebas.gd`). Anotado en la tarea 2 de la G0.

### 2. `newGame` (partida.ts): la semilla 0 da la misma partida que la 1

- **Dónde:** `newGame(semilla, modo)`, en `src/core/partida.ts`: `semilla: semilla >>> 0, rng: (semilla >>> 0) || 1`.
- **Qué pasa:** el generador de la partida arranca en `S.rng`, que es la semilla… salvo si es 0, que pasa a 1. La partida
  de la semilla 0 es, tirada a tirada, la de la semilla 1; solo cambia el campo `semilla` (0 en una, 1 en la otra). Lo
  mismo con cualquier semilla que valga 0 al quedarse con sus 32 bits de abajo (4294967296, 8589934592…).
- **Cómo se reproduce:** `newGame(0)` y `newGame(1)` dan el mismo estado, salvo `semilla`.
- **Por qué se deja:** es una regla del original (mulberry32 funciona igual de bien con 0, así que el «o 1» no hace falta,
  pero quitarlo cambiaría la partida de la semilla 0), y la G0 no cambia ninguna. `Partida.newGame` hace lo mismo (lo
  prueba `pruebas/pruebas.gd`, también sin nadie dentro al empezar, que es cuando se ve cómo nace `S.rng`). Anotado en
  la tarea 3 de la G0.

### 3. `crearRefugiado` (refugiados.ts): el nombre de quien llega puede repetir el de alguien que espera en el muelle

- **Dónde:** `crearRefugiado(S, o)`, en `src/core/refugiados.ts`:
  `const enUso = S.refugiados.map(r => r.nombre).concat(S.llegadas.map(r => r.nombre))`.
- **Qué pasa:** a quien llega se le da un nombre que no lleve nadie de dentro (`S.refugiados`) ni de la puerta
  (`S.llegadas`), pero no se miran los que esperan el barco en el muelle (`S.muelle`). Si el barco se retrasa y alguien
  pasa la noche en la caseta del muelle, quien llegue al día siguiente (o un náufrago, o el herido del evento) puede
  llamarse igual; y si después el del muelle acepta quedarse, hay dos personas con el mismo nombre dentro, y el diario
  no las distingue. Parece un descuido: el muelle es de la v0.4 y la lista de nombres en uso, anterior.
- **Cómo se reproduce:** con alguien en `S.muelle`, llamar a `crearRefugiado(S)` las veces que haga falta: acaba saliendo
  su nombre (cosa que no pasa con los de `S.refugiados` ni con los de `S.llegadas` mientras queden nombres libres).
- **Por qué se deja:** cambiarlo cambiaría qué nombres salen (la lista de nombres libres es de donde tira `pick`), y con
  ello todas las partidas en las que haya alguien en el muelle. `Refugiados.crearRefugiado` hace lo mismo (lo prueba el
  escenario «nombres agotados» de `pruebas/pruebas.gd`). Anotado en la tarea 3 de la G0.

### 4. `comprar` (barco.ts): comprar una cantidad negativa es vender

- **Dónde:** `comprar(S, recurso, n)`, en `src/core/barco.ts`:
  `n = n || 1; … if (S.dinero < precio * n) return false; S.dinero -= precio * n; S[recurso] += enBalas(recurso, n);`.
- **Qué pasa:** no se mira que `n` sea una cantidad de verdad. Con un número negativo, el «no me llega el dinero» nunca
  salta (el precio sale negativo), el dinero **sube** y el recurso baja: se vende al precio de compra, y sin mirar si
  hay tanto (el recurso puede quedar en negativo). Con decimales se compran trozos de unidad (`n = 2.5`), y con 0 se
  compra una (`0 || 1` es 1).
- **Cómo se reproduce:** con el barco fondeado, `comprar(S, 'comida', -2)` → `true`: +40 chelines y −2 de comida.
- **Por qué se deja:** la interfaz solo pide cantidades enteras y positivas, y la G0 no cambia ninguna regla.
  `Barco.comprar` hace lo mismo con negativos, decimales, 0 y `null` (lo prueba el escenario «barco · quedarse, embarcar,
  comprar y zarpar» de `pruebas/pruebas.gd`). Anotado en la tarea 5 de la G0.

### 5. `runSim` y `runSimCampana` (auto.ts): de las opciones, solo cinco hacen algo

- **Dónde:** `runSim(opciones)` y `runSimCampana(opciones)`, en `src/core/auto.ts`:
  `const K = Object.assign({}, CONFIG.sim, opciones || {})`, con `OpcionesSim = Partial<typeof CONFIG.sim>`.
- **Qué pasa:** el tipo dice que a una tanda de simulaciones se le puede cambiar cualquier cifra de `CONFIG.sim`, pero
  de esa copia `K` solo se leen `estrategias`, `partidas`, `semillaBase`, `maxDias` (en `runSimCampana`, ni esa) y
  `retenerAdultos`. Todo lo demás (`adaptativa`, `compra`, `reservaDias`, `lamparaMin`, `medicinaDia`…) lo lee el
  autojugador directamente de `CONFIG.sim`, así que pasarlo en las opciones no cambia nada, y no avisa.
- **Cómo se reproduce:** `runSim({ partidas: 3, estrategias: ['ciclo'] })` y lo mismo añadiendo
  `adaptativa: { …, cicloNivel: 1, cicloEncendidas: 1, cicloApagadas: 3 }` dan la misma tabla, y la estrategia se sigue
  llamando «Alta 4 noches, apagada 1».
- **Por qué se deja:** la G0 no cambia nada, y nadie lo usa (la página de simulación y `tools/sim.cjs` llaman a las dos
  sin opciones). `Auto.runSim` y `Auto.runSimCampana` hacen lo mismo: para probar otras cifras hay que cambiarlas en
  `CONFIG.sim`, que es lo que mira el autojugador. Anotado en la tarea 6 de la G0.

### 6. `runSim` y `runSimCampana` (auto.ts): con 0 partidas, la tabla sale llena de `NaN`

- **Dónde:** las medias y los porcentajes de las dos tablas, en `src/core/auto.ts`: `… / a.length`, `… / res.length`.
- **Qué pasa:** con `partidas: 0` en las opciones no hay nada que promediar y todo se divide entre 0: las medias, la
  mediana y los porcentajes salen `NaN` (en JSON, `null`); solo «chelines por noche» y «% de noches a oscuras», que
  miran antes si hubo alguna noche, salen 0.
- **Cómo se reproduce:** `runSim({ partidas: 0 })`.
- **Por qué se deja:** es lo que hace el original con una petición que no tiene sentido, y nadie la hace.
  `Auto.runSim` y `Auto.runSimCampana` dan lo mismo, cifra a cifra (comprobado a mano contra Node en la tarea 6; no
  está en el comparador porque Godot avisa por la salida de error cada vez que escribe un `NaN` en JSON). Anotado en la
  tarea 6 de la G0.

## Lo que no se ha copiado

Cosas que el núcleo web hace por ser JavaScript y que el núcleo en GDScript **no** repite. Ninguna se alcanza jugando ni
con el comparador (la interfaz y el piloto pasan siempre lo que las funciones esperan); se apuntan para que conste dónde
los dos núcleos no contestan lo mismo.

### A. `accionReparar` (dia.ts): una «estructura» que no existe, pero que JavaScript encuentra

- **Dónde:** `accionReparar(S, estructura)`, en `src/core/dia.ts`: `if (!puedeActuar(S) || !(estructura in ESTRUCTURA)) return false;`.
  (El mismo `in ESTRUCTURA` está en `motivoAccion`, en `src/core/noche.ts`.)
- **Qué pasa en el original:** `in` también da por buenas las claves que todo objeto de JavaScript hereda (`toString`,
  `constructor`, `valueOf`…). Con una de ellas la acción sigue adelante: gasta 2 de materiales y una acción, deja en el
  estado `S.toString = NaN` y escribe en el diario «Clavas tablones en function toString() { [native code] } hasta que
  te sangran los nudillos. +15.». Devuelve `true`.
- **Cómo se reproduce:** de día y con materiales, `accionReparar(S, 'toString')`.
- **Qué hace el port:** `Dia.accionReparar` solo acepta las tres claves de `Textos.ESTRUCTURA` (vallas, puertas, torre);
  con cualquier otra cosa devuelve `false` y no toca nada. Es lo que hace el original con todo lo demás que no es una
  estructura («tejado», «», `null`, 0…; lo prueba `pruebas/pruebas.gd`). Anotado en la tarea 4 de la G0.

### B. Argumentos de otro tipo que JavaScript convierte (dia.ts, eventos.ts y refugiados.ts)

Lo que **ya no está aquí**: lo que el núcleo recibe de fuera como un sí o un no. `resolverLlegada(S, acoger)`,
`ponerCuarentena(S, id, si)`, la oferta de `pedirQuedarse`, la cantidad de `comprar` (`n || 1`), el `retener` del
autojugador y la fecha de `resumenPartida` (`fecha || ''`) pasan por `Js.cierto`, que es el `!!x` de JavaScript: una
lista o un objeto vacíos (`[]`, `{}`) valen por «sí» (en GDScript valdrían por «no») y un `NaN`, por «no» (en GDScript
valdría por «sí»). Hasta la revisión final de la G0, `resolverLlegada` y `ponerCuarentena` usaban el sí y el no de
GDScript, y con `[]`, `{}` y `NaN` no contestaban lo que el original; ahora sí (lo prueba el escenario «el sí y el no de
JavaScript» de `pruebas/pruebas.gd`, contra Node).

Lo que sigue sin contestar lo mismo:

- `fijarLuz(S, nivel)`: el original redondea lo que llegue con `Math.round`, que antes lo convierte en número. Con un
  número, con `true` (1) y con un texto que es un número (`'2'` → 2, `'1.6'` → 2, `''` → 0), los dos contestan lo mismo.
  Con un texto que no es un número (`'abc'`), el original deja `S.luz = NaN` y el port, 0 (para Godot, `float('abc')`
  es 0). Con `null`, `[]` o `{}`, Godot da un error (`Nonexistent 'float' constructor`, en `Js.round`) y la luz se
  queda en 0; el original contesta 0 con `null` y con `[]`, y deja `S.luz = NaN` con `{}`. (Comprobado con los dos
  núcleos en la revisión final de la G0.)
- `herir(S, r, causa)` con una causa que no es un texto ni `null`: la causa va tal cual a la línea del diario
  («Moral −10 a Vicente: …»). El original escribe lo que JavaScript haga con ella (con `[]`, nada; con `{}`,
  «[object Object]»; con `5`, «5») y, si vale por «no» (`0`, `NaN`), «está herido». El port escribe «está herido» con
  `[]`, `{}` y `0` (aquí se mira con el sí y el no de GDScript: es un texto lo que se espera, no un sí o un no), y con
  un número que no sea 0 Godot da un error (la causa tiene que ser un texto): la herida queda puesta, pero ni baja la
  moral ni se escribe la línea, y la función no devuelve `true`. Con un texto, con `''`, con `null` y sin causa, los
  dos hacen lo mismo (probado). El núcleo la llama siempre con un texto o con `null`.
- `elegirEvento(S, i)`: en el original, `i = '0'` (un texto) encuentra la opción 0, pero luego no es «la 0» ni «la 1»
  para el evento (compara con `===`) y se toma por la última; el port contesta `false`, como con cualquier índice que
  no existe. Con números (también negativos, con decimales o fuera de la lista) y con `null`, los dos contestan lo mismo
  (probado).
- `elegirEvento(S, i)` con un evento que no existe: si `S.evento.id` no es el de ningún evento de `EVENTS` (un estado
  estropeado: jugando no pasa, el id lo pone siempre `tirarEvento`), el original **lanza una excepción**
  (`EVENTS.find(…)` no encuentra nada y se llama a `.elegir` de `undefined`) y deja el evento como estaba, sin resolver.
  El port no tiene excepciones: no llama a ninguna función de evento, da la decisión por tomada (sin resultado, con la
  opción «Seguir») y devuelve `true`. No es una regla distinta, es lo que cada lenguaje hace con un estado que ya está
  mal; se apunta porque ahí los dos núcleos no contestan lo mismo.
- `elegirEvento(S, i)` con un evento que existe pero no pide decisión: si `S.evento.decision` es `true` y `S.evento.id`
  es el de un evento de `EVENTS` que no tiene `elegir` (niebla, tormenta, horda, banco, grieta, radio; otro estado
  estropeado: `tirarEvento` solo pone `decision` a los que tienen opciones), el original **lanza una excepción**
  (`elegir is not a function`) y deja el evento como estaba. El port hace lo que corresponde en GDScript: Godot da un
  error de script al pedir una clave que no existe (en el comparador, el `{"error": true}` que casa con la excepción), y
  el evento se queda también como estaba. Aquí los dos núcleos sí contestan «lo mismo»; se apunta para que conste que
  ese error de Godot es el del original y no uno del port.
- `NaN` donde se espera un nivel: con `fijarLuz(S, NaN)` el original deja `S.luz = NaN` (ni el redondeo ni los
  límites lo quitan) y el port se queda con un nivel entero (lo que dé `int(NAN)`, ya entre 0 y el máximo: 0). No se
  alcanza desde la interfaz ni desde el comparador: ninguno de los dos pasa nunca un `NaN`. (Donde se espera un sí o un
  no, un `NaN` vale ya por «no» en los dos: ver arriba.)

Anotado en la tarea 4 de la G0 (los dos últimos puntos, en la tarea 5) y corregido en la revisión final (el sí y el no
de JavaScript, lo que hace de verdad `fijarLuz` con lo que no es un número, y `herir`).

### C. Argumentos que no existen o de otro tipo en la noche y en el barco (noche.ts y barco.ts)

- `motivoAccion(S, 'reparar', estructura)`: tiene el mismo `in ESTRUCTURA` que `accionReparar` (apartado A). Con una
  clave heredada (`'toString'`…) el original no dice «No existe»: sigue adelante y contesta lo de los materiales (o
  `null`, si hay); el port contesta «No existe», como con cualquier otra cosa que no sea vallas, puertas o torre
  (probado con «tejado», «», `null`, un número y sin el argumento).
- `comprar(S, recurso, n)` con una clave heredada: en el original, `CONFIG.barco.precios['toString']` no es
  `undefined` (es una función), así que la compra sigue adelante, deja `S.dinero = NaN` y devuelve `true`. El port solo
  vende lo que tiene precio; con lo demás («dinero», «reputacion», «», `null`…) devuelve `false`, igual que el original
  (probado).
- `comprarDefensa(S, cual)` con una clave heredada: lo mismo. En el original, `CONFIG.barco.defensa['toString']` no es
  `undefined` (es una función) y su `precio` sí, así que el «no me llega el dinero» no salta: como `cual` no es
  `'refuerzo'`, **contrata al guardia** (si no había uno), deja `S.dinero = NaN` y devuelve `true`. El port solo vende
  lo que está en `CONFIG.barco.defensa` (refuerzo y guardia); con cualquier otra cosa devuelve `false` y no toca nada.
  No se alcanza desde la interfaz, que solo ofrece esas dos.
- `prevision(S, nivel)` con un nivel que no existe: el original lanza una excepción (no hay `CONFIG.luz.niveles[nivel]`)
  con un nivel negativo, con decimales o mayor que 4. En el port, un índice negativo cuenta desde el final de la lista
  (−1 es el nivel 4) y uno con decimales pierde los decimales; con uno mayor que 4, Godot da un error. La interfaz y el
  piloto piden siempre un nivel de 0 a 4 (probados los cinco).
- `calcularDefensa(S, horda)` sin el segundo argumento: en el original `undefined` no es `null`, así que cuenta como
  «la noche de verdad» con una horda que no es un número (nadie deja de disparar por haber parado ya la horda, y se
  tira del azar). En el port el argumento es obligatorio: sin él, Godot da un error. Todo el núcleo la llama con `null`
  (la previsión) o con un número (la noche).

Anotado en la tarea 5 de la G0 (`comprarDefensa`, en la tarea 6).

### D. Estrategias que no existen en el autojugador (auto.ts)

Una estrategia de luz es un nivel (0 a 4) o uno de los textos `'demanda'`, `'demandaApaga'` y `'ciclo'`; la página de
simulación y `tools/sim.cjs` solo usan las de `CONFIG.sim.estrategias`. Con cualquier otro **texto**, los dos núcleos
hacen lo mismo (la partida se juega como «demanda» y el nombre de la estrategia es el propio texto; lo compara el bloque B
del comparador). Donde no contestan lo mismo:

- `nombreEstrategia(n)` con un número que no es un nivel: el original lanza una excepción (no hay
  `CONFIG.luz.niveles[n]`) con un número negativo, con decimales o mayor que 4. En el port pasa lo que en `prevision`
  (apartado C): un índice negativo cuenta desde el final de la lista («Luz -1 (Máxima)»), uno con decimales los pierde
  («Luz 1.5 (Baja)») y con uno mayor que 4 Godot da un error.
- `simularPartida(n, …)` con un nivel con decimales (1,5): en el original la partida se juega (la luz se redondea cada
  noche) hasta que llega el primer barco, y ahí lanza una excepción: el autojugador pide la previsión de ese nivel para
  decidir si contrata al guardia. En el port, por lo mismo que arriba, esa previsión es la del nivel 1 y la partida
  sigue hasta el final. Con un nivel negativo o mayor que 4 los dos contestan lo mismo (la luz se queda entre apagada y
  el máximo, y la previsión del barco se pide siempre de un nivel que existe).
- `nombreEstrategia(x)` con algo que no es un número ni un texto: el original devuelve `String(x)` («1,2» para una
  lista, «[object Object]» para un objeto, «undefined» sin argumento); el port, lo que escribe Godot («[1, 2]»…), y sin
  argumento da un error. Con `null` los dos devuelven «null».
- `simularPartida` con `maxDias` con decimales: el original compara las noches con el número tal cual; en el port es
  un entero y Godot le quita los decimales al recibirlo.

Anotado en la tarea 6 de la G0.
