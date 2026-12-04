# LUMEN en Godot

LUMEN — el faro. Juego de gestión por turnos. Este repositorio es el paso del juego web (TypeScript + Vite) a **Godot 4.7**.

Ahora mismo está en la **fase G0**: portar el núcleo de reglas (`src/core` del repo web, v0.5.1) a GDScript **sin cambiar
ninguna regla, cifra, texto ni tirada**, y demostrarlo partida a partida contra el núcleo web. Todavía no hay escenas ni
interfaz: solo el núcleo y sus pruebas.

## Qué hay

| Ruta | Qué es |
|---|---|
| `project.godot` | El proyecto de Godot (sin escena principal todavía) |
| `scripts/core/js.gd` | `Js`: lo que JavaScript hace distinto que GDScript (división, redondeo, ordenación estable, números en los textos…) |
| `scripts/core/azar.gd` | `Azar`: el generador de la partida y sus tiradas (`azar.ts`) |
| `scripts/core/config.gd` | `Config`: `CONFIG`, todas las cifras del juego (`config.ts`) |
| `scripts/core/textos.gd` | `Textos`: nombres, etiquetas y frases fijas (`textos.ts`) |
| `scripts/core/calendario.gd` | `Calendario`: el año de la partida: fecha, día del barco, estaciones (`calendario.ts`) |
| `scripts/core/diario.gd` | `Diario`: escribir en el diario y dar forma a lo que se escribe (`diario.ts`) |
| `scripts/core/refugiados.gd` | `Refugiados`: la gente del faro: moral, experiencias y tareas, heridas y mordeduras, examinar, echar… (`refugiados.ts`) |
| `scripts/core/partida.gd` | `Partida`: crear una partida, puntuarla, acabarla y resumirla; la reputación (`partida.ts`, sin la migración de partidas antiguas) |
| `scripts/core/dia.gd` | `Dia`: la mañana (el parte, el naufragio, el clima, las llegadas) y el día del guardián: sus acciones y la luz (`dia.ts`) |
| `scripts/core/eventos.gd` | `Eventos`: `EVENTS`, la lista de eventos del día (cada uno con sus funciones, como `Callable`), la tirada que elige uno y lo que pasa al resolverlo (`eventos.ts`) |
| `scripts/core/noche.gd` | `Noche`: la defensa y su previsión, las tareas de los refugiados (orden, avisos y resolución), la cena y la noche entera (`noche.ts`) |
| `scripts/core/barco.gd` | `Barco`: la llegada del barco, quién embarca y quién se queda, la tienda y la defensa que vende, y zarpar (`barco.ts`) |
| `scripts/core/auto.gd` | `Auto`: **de momento, solo `autoTareas`** (el reparto de tareas, que el piloto del comparador llama cada día); el resto de `auto.ts` (el autojugador y las simulaciones) está por portar |
| `scripts/core/lumen.gd` | `Lumen`: la fachada, con los mismos nombres que exporta `src/core/index.ts`; `Lumen.portadas()` dice cuáles están ya (64 de 68: faltan `simularPartida`, `runSim`, `runSimCampana` y `nombreEstrategia`) |
| `referencia/lumen-core-web-final.cjs` | El núcleo web compilado (repo web, etiqueta `web-final`). Es la referencia: **no se toca nunca** |
| `pruebas/pruebas.gd` | Pruebas propias: `Js`, `Azar`, `Textos`, `Diario`, `Refugiados`, `Partida`, `Dia`, `Eventos`, `Noche`, `Barco` y lo que hay de `Auto` contra lo que da Node, y la comprobación de claves del servidor |
| `pruebas/servidor_nucleo.gd` | El «servidor del núcleo»: Godot sin ventana que ejecuta lo que le pide el comparador |
| `tools/esperados-js.cjs` | Escribe `pruebas/esperados-js.json`: los valores de JavaScript para las pruebas (los de textos, diario, refugiados, partida, el día, los eventos, la noche y el barco, sacados del núcleo web compilado) |
| `tools/comparar-godot.cjs` | El comparador: núcleo web (A) frente al de Godot (B), llamada a llamada |
| `tools/probar-servidor.cjs` | Prueba el servidor del núcleo por su tubería: cómo lee las líneas y qué contesta cuando algo va mal |
| `docs/fallos-heredados.md` | Fallos del original que se conservan a propósito |

## Qué hace falta

- **Godot 4.7.2** (la versión de consola). Las herramientas leen su ruta de la variable de entorno `LUMEN_GODOT`; si no
  está, usan `C:\Users\Francisco\Downloads\Godot_v4.7.2-stable_win64.exe\Godot_v4.7.2-stable_win64_console.exe`.
- **Node 24** (solo para las herramientas de prueba; no hay dependencias que instalar).

En los ejemplos, `godot` es esa ruta de Godot. Todo se ejecuta desde la raíz del repositorio y sin ventana (`--headless`).

## Cómo se ejecutan las pruebas

```
node tools/esperados-js.cjs
godot --headless --path . --import
godot --headless --path . --script res://pruebas/pruebas.gd
```

1. `esperados-js.cjs` escribe `pruebas/esperados-js.json` (no está en git; sale igual cada vez).
2. `--import` hace que Godot apunte las clases con nombre (`Js`, `Azar`, `Lumen`…) en su caché (`.godot/`, que tampoco está en
   git). Hace falta la primera vez y cada vez que se añade o se mueve un script con `class_name`; si falta, Godot dice
   `Identifier "Js" not declared in the current scope`.
3. `pruebas.gd` escribe `OK (… comprobaciones)` y sale con 0; si algo no coincide, dice qué y sale con 1. También falla
   si Godot da algún error de script mientras se ejecutan (un error no corta la prueba: la función devuelve `null` y se sigue).

Los refugiados, la partida, el día, los eventos, la noche y el barco se prueban con **escenarios**: `esperados-js.cjs`
crea partidas con el núcleo web y les va haciendo cosas (acoger gente, herir, morder, examinar, echar, cambiar la moral,
pedir lo que rinde cada tarea, amanecer, resolver llegadas y eventos, gastar las acciones del día, repartir y resolver
las tareas, cenar, pasar la noche, pedir a alguien que se quede, embarcar, comprar, zarpar…), y apunta de cada paso lo que devuelve la
función y lo que cambia en el estado; `pruebas.gd` repite los mismos pasos con el núcleo portado y tiene que salir lo
mismo, paso a paso. Así se prueban también las funciones que el núcleo web no exporta.

Para llegar a las ramas que una partida corriente casi nunca pisa, un escenario puede **poner las tiradas** (inyecta un
generador que da primero los valores que se le dicen y después los de una semilla) y **cambiar una cifra de `CONFIG`**
(al acabar el escenario vuelve a ser la que era). Los escenarios del día y de los eventos pasan por cada frase de
`dia.ts` y de `eventos.ts` y por cada opción de cada evento, y los de la noche y del barco, por cada frase de `noche.ts`
y de `barco.ts`, por las cuatro estaciones y por el final del año (el contrato cumplido), que las partidas del
comparador no alcanzan: `esperados-js.cjs` lo comprueba él mismo y, si alguna deja de salir, lo dice y no escribe el
archivo. `pruebas.gd` tarda algo menos de 30 segundos.

El servidor del núcleo tiene su propia prueba (hace falta haber pasado antes el `--import`):

```
node tools/probar-servidor.cjs
```

Le escribe por la tubería varias órdenes de golpe, órdenes partidas en pedazos, líneas largas, órdenes mal hechas y estados
con las claves desordenadas, y mira lo que contesta. Escribe `OK (… comprobaciones)` y sale con 0, o dice qué falla y sale con 1.

## Cómo se ejecuta el comparador

```
node tools/comparar-godot.cjs [--semillas N] [--hasta-no-portada] [--espera S]
```

Compara lo que exportan los dos núcleos (nombres, tipos y datos: `CONFIG`, `TAREAS`…), juega partidas al azar con el núcleo
web, **enteras** (hasta que acaban o hasta 400 pasos), y, por cada llamada, le pide lo mismo al servidor del núcleo de
Godot (compara lo devuelto y el estado entero de la partida); llama una a una a las funciones de refugiados y de partida
sobre partidas recién creadas, y a las del día y de la noche a las que las partidas no llaman directamente (bloque R), y
recorre el calendario día a día. Sale con 0 si todo es idéntico, con 1 (y la primera diferencia) si no, y con 2 si
no puede arrancar o el servidor deja de contestar. Rehace él solo la caché de clases de Godot si hace falta.

Del bloque A dice al final cómo han acabado las partidas (modos, finales, muertos, eventos…), con las mismas líneas que
`tools/comparar.cjs` del repo web: con las mismas semillas tienen que salir iguales (con 200: 86.222 llamadas y 2.952
noches; despido 87, hambre 6, sed 20, torre 87). Con 200 partidas tarda unos dos minutos.

- `--semillas N`: cuántas partidas (por defecto, 200).
- `--hasta-no-portada`: mientras el port no esté completo, lo que queda por portar de `auto.ts` (`simularPartida`,
  `runSim`, `runSimCampana` y `nombreEstrategia`) no cuenta como fallo: sale en una lista («sin portar»), y los bloques
  que lo usan (las simulaciones y la parte de campaña del calendario) se dejan para cuando esté. Sin la opción, eso son
  diferencias. Con ella o sin ella, que falte **cualquier otra cosa** es una diferencia: las partidas del bloque A, el
  bloque R y el calendario tienen que salir enteros.
- `--espera S`: segundos que se espera cada respuesta del servidor (por defecto, 30). Si una no llega (un bucle sin fin en
  el núcleo portado, por ejemplo), dice a qué orden no ha contestado y sale con 2.

Además de comparar, hay una cosa que el comparador no puede ver y mira el servidor antes de contestar: que los diccionarios
del estado tengan las claves como un objeto de JavaScript (todas de texto y, si alguna es un número entero, esas primero y de
menor a mayor). Si no, el servidor lo dice y el comparador lo da como diferencia.

Mientras dure la G0, lo normal es:

```
node tools/comparar-godot.cjs --hasta-no-portada
```

## Reglas del port

- Mismos nombres que en TypeScript (funciones, claves del estado y de `CONFIG`), aunque no sea el estilo de GDScript.
- El estado de la partida es un `Dictionary` con las mismas claves, en el mismo orden y con los mismos valores.
- No se reordena nada que cambie cuántas veces o en qué orden se tira del azar.
- Las operaciones de la tabla de `scripts/core/js.gd` se hacen siempre con `Js`, nunca con las de Godot: ninguna `/` entre
  dos enteros, ningún `round()`, ningún `sort_custom`, ningún `str()` de un número que vaya a un texto del juego.
- `scripts/core/` no sabe nada de escenas ni de nodos: solo funciones `static`.

## Tres cosas de Godot que conviene saber

- **El registro en archivo está apagado** en `project.godot` (`debug/file_logging`): el servidor del núcleo escribe en la
  salida estándar el estado entero de la partida en cada llamada, y Godot lo copiaría todo a `user://logs`. Cuando haya
  juego (fase G1) se decide si se vuelve a encender.
- **El lector de JSON de Godot no es exacto** con los números con decimales (se desvía en el último bit en uno de cada
  diez). Por eso los valores de prueba y lo que el comparador manda al servidor llevan esos números como sus 8 bytes en
  hexadecimal. De Godot hacia fuera no hay problema.
- **Godot no deja leer la entrada estándar tal cual** (4.7.2, Windows): `OS.read_string_from_stdin` quita los saltos de
  línea del final de cada lectura, y `OS.read_buffer_from_stdin` devuelve el búfer entero sin decir cuánto ha leído, con
  restos de lecturas anteriores detrás. El servidor del núcleo se las arregla (lo explica la cabecera de
  `pruebas/servidor_nucleo.gd`), pero pide las órdenes en ASCII: el comparador escribe lo demás como `\uXXXX`.
