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
