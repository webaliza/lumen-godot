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
