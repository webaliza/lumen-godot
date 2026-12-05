# LUMEN en Godot

LUMEN — el faro. Juego de gestión por turnos. Este repositorio es el paso del juego web (TypeScript + Vite) a **Godot 4.7**.

Lo que hay es la **fase G0, terminada**: el núcleo de reglas (`src/core` del repo web, v0.5.1) portado entero a GDScript
**sin cambiar ninguna regla, cifra, texto ni tirada**, y la demostración, partida a partida, de que se comporta igual que
el núcleo web. Todavía no hay escenas ni interfaz (llegan con la fase G1): solo el núcleo y sus pruebas. Lo que la
interfaz tiene que saber del núcleo para usarlo bien está en [Para la fase G1](#para-la-fase-g1-lo-que-la-interfaz-tiene-que-saber-del-núcleo).

En corto, para comprobarlo todo (unos seis minutos; el detalle, más abajo):

```
node tools/esperados-js.cjs
godot --headless --path . --import
godot --headless --path . --script res://pruebas/pruebas.gd
node tools/probar-servidor.cjs
node tools/comparar-godot.cjs
node tools/comparar-sim.cjs
```

## Qué hay

| Ruta | Qué es |
|---|---|
| `project.godot` | El proyecto de Godot (sin escena principal todavía) |
| `scripts/core/js.gd` | `Js`: lo que JavaScript hace distinto que GDScript (división, redondeo, ordenación estable, números en los textos, lo que vale por «sí» y por «no», los números al pasar por un JSON, el orden de las claves…) |
| `scripts/core/azar.gd` | `Azar`: el generador de la partida y sus tiradas (`azar.ts`) |
| `scripts/core/config.gd` | `Config`: `CONFIG`, todas las cifras del juego (`config.ts`) |
| `scripts/core/textos.gd` | `Textos`: nombres, etiquetas y frases fijas (`textos.ts`) |
| `scripts/core/calendario.gd` | `Calendario`: el año de la partida: fecha, día del barco, estaciones (`calendario.ts`) |
| `scripts/core/diario.gd` | `Diario`: escribir en el diario y dar forma a lo que se escribe (`diario.ts`) |
| `scripts/core/refugiados.gd` | `Refugiados`: la gente del faro: moral, experiencias y tareas, heridas y mordeduras, examinar, echar… (`refugiados.ts`) |
| `scripts/core/partida.gd` | `Partida`: crear una partida, puntuarla, acabarla y resumirla; la reputación (`partida.ts`, sin la migración de partidas antiguas). Y guardarla en un texto y volver a cargarla (`aTexto` y `deTexto`, que no están en el núcleo web) |
| `scripts/core/dia.gd` | `Dia`: la mañana (el parte, el naufragio, el clima, las llegadas) y el día del guardián: sus acciones y la luz (`dia.ts`) |
| `scripts/core/eventos.gd` | `Eventos`: `EVENTS`, la lista de eventos del día (cada uno con sus funciones, como `Callable`), la tirada que elige uno y lo que pasa al resolverlo (`eventos.ts`) |
| `scripts/core/noche.gd` | `Noche`: la defensa y su previsión, las tareas de los refugiados (orden, avisos y resolución), la cena y la noche entera (`noche.ts`) |
| `scripts/core/barco.gd` | `Barco`: la llegada del barco, quién embarca y quién se queda, la tienda y la defensa que vende, y zarpar (`barco.ts`) |
| `scripts/core/auto.gd` | `Auto`: el autojugador y las simulaciones: el reparto de tareas (`autoTareas`), una fase resuelta como la resolvería el autojugador (`autoPaso`), una partida entera con una estrategia de luz (`simularPartida`) y las dos tablas de la simulación (`runSim`, `runSimCampana`) (`auto.ts`) |
| `scripts/core/lumen.gd` | `Lumen`: la fachada, con los mismos nombres que exporta `src/core/index.ts`: los 68 que quedan al quitar los tres de la migración de partidas antiguas (62 funciones y 6 datos). `Lumen.portadas()` los da en su orden |
| `scripts/core/lumen_ui.gd` | `LumenUI`: la otra fachada, para la interfaz: lo que `src/ui` del repo web importa del núcleo y `Lumen` no tiene (23 nombres: `porId`, `puedeActuar`, `rendimientoAccion`, `vendraOtroBarco`, `chelines`, `pct`…), más `aTexto` y `deTexto`. `LumenUI.nombres()` los da. No entra en `Lumen.portadas()` |
| `referencia/lumen-core-web-final.cjs` | El núcleo web compilado (repo web, etiqueta `web-final`). Es la referencia: **no se toca nunca** |
| `pruebas/pruebas.gd` | Pruebas propias: `Js`, `Azar`, `Textos`, `Diario`, `Refugiados`, `Partida`, `Dia`, `Eventos`, `Noche`, `Barco` y `Auto` contra lo que da Node; la comprobación de claves (`Js.claves_mal`); guardar y cargar (el texto, los tipos y partidas enteras guardadas y cargadas en cada fase), y `LumenUI` |
| `pruebas/servidor_nucleo.gd` | El «servidor del núcleo»: Godot sin ventana que ejecuta lo que le pide el comparador |
| `pruebas/sim.gd` | La simulación por consola: las mismas dos tablas que `tools/sim.cjs` del repo web, con el núcleo portado |
| `tools/esperados-js.cjs` | Escribe `pruebas/esperados-js.json`: los valores de JavaScript para las pruebas (los de textos, diario, refugiados, partida, el día, los eventos, la noche, el barco y el autojugador, sacados del núcleo web compilado) |
| `tools/comparar-godot.cjs` | El comparador: núcleo web (A) frente al de Godot (B), llamada a llamada |
| `tools/comparar-sim.cjs` | Compara, línea a línea, lo que escribe `pruebas/sim.gd` con lo que escribe `tools/sim.cjs` del repo web |
| `tools/probar-servidor.cjs` | Prueba el servidor del núcleo por su tubería: cómo lee las líneas y qué contesta cuando algo va mal |
| `docs/fallos-heredados.md` | Fallos del original que se conservan a propósito |

## Qué hace falta

- **Godot 4.7.2** (la versión de consola). Las herramientas leen su ruta de la variable de entorno `LUMEN_GODOT`; si no
  está, usan `C:\Users\Francisco\Downloads\Godot_v4.7.2-stable_win64.exe\Godot_v4.7.2-stable_win64_console.exe`.
- **Node 24** (solo para las herramientas de prueba; no hay dependencias que instalar).
- Para `tools/comparar-sim.cjs`, además, **el repo web** (solo se lee su `tools/sim.cjs`): lo busca en la variable
  `LUMEN_WEB` y, si no está, en `../LUMEN`, al lado de este repositorio.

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
archivo.

Del autojugador, el comparador solo ve cómo acaban las partidas simuladas (un resumen de trece cifras). Por eso hay cuatro
partidas jugadas **fase a fase** con `autoPaso` (lo que `simularPartida` repite hasta el final), mirando el estado entero
después de cada una: quien sigue la demanda y apaga cuando no aguanta, el ciclo, la luz fija y la luz siempre apagada
(que acaba en despido). Como el autojugador encierra a quien tiene fiebre, en sus partidas nunca hay un mordido a la
vista al que echar: en las tres primeras se marca a alguien a mano una mañana, para que pase también por ahí.

**Guardar y cargar** (`Partida.aTexto` y `Partida.deTexto`) se prueba de tres maneras. El texto y los tipos: lo que era
`int` vuelve `int` y lo que era `float`, `float`; los 2.000 números de las pruebas de `Js.texto` (y `NaN`, los infinitos,
`-0.0` y enteros de más de 53 bits) vuelven bit a bit; las claves vuelven en su orden y como `String`; lo que no es una
partida guardada da `{}`. Lo que fallaba: una partida a medias guardada y cargada pasa la noche, y es la misma
noche que sin guardar. Y seis partidas enteras del autojugador (campaña e infinito, seis estrategias de luz) jugadas dos
veces, una seguida y otra **guardándola y cargándola antes de cada fase** (836 veces: en la mañana, el parte, las
llegadas, el evento, el barco, el día, la noche y el final): después de cada fase las dos tienen que ser idénticas dato a
dato y tipo a tipo, `S.rng` incluido. (Con muchas más partidas, con el piloto que hace de todo y contra el núcleo web,
el bloque G del comparador.)

`pruebas.gd` tarda unos 35 segundos.

El servidor del núcleo tiene su propia prueba (hace falta haber pasado antes el `--import`):

```
node tools/probar-servidor.cjs
```

Le escribe por la tubería varias órdenes de golpe, órdenes partidas en pedazos, líneas largas, órdenes mal hechas, estados
con las claves desordenadas y la orden de guardar y cargar, y mira lo que contesta. Escribe `OK (… comprobaciones)` y sale con 0, o dice qué falla y sale con 1.

## Cómo se ejecuta el comparador

```
node tools/comparar-godot.cjs [--semillas N] [--espera S]
```

Es `tools/comparar.cjs` del repo web con Godot al otro lado de una tubería: cada llamada que se hace al núcleo web (A) se
le pide también al servidor del núcleo de Godot (B), y se comparan lo devuelto y, si la función juega una partida, el
estado entero. Sale con 0 si todo es idéntico, con 1 (y la primera diferencia: bloque, semilla, paso, llamada y en qué
dato) si no, y con 2 si no puede arrancar o el servidor deja de contestar. Rehace él solo la caché de clases de Godot si
hace falta.

| Bloque | Qué compara |
|---|---|
| 0 · exportaciones | Los nombres que exporta cada núcleo (los 68), sus tipos y sus datos (`CONFIG`, `EVENTS`, `EXPERIENCIAS`, `ORDEN_TAREAS`, `TAREAS`, `ship`), y `mulberry32` |
| A · partidas al azar | Partidas **enteras** (hasta que acaban o hasta 400 pasos), la mitad en campaña y la mitad en el infinito. Las juega un piloto que decide al azar con un generador propio, desde quien lo hace todo con orden hasta quien lo hace todo al tuntún |
| G · guardar y cargar | Otras 20 partidas del mismo piloto (este bloque no está en el original), con la partida de Godot **guardada en un texto y vuelta a cargar después de cada llamada** (`Partida.aTexto` y `Partida.deTexto`): tiene que seguir idéntica a la del núcleo web, que juega sin interrupciones. Además, el servidor mira cada vez que la partida cargada sea la guardada dato a dato y tipo a tipo |
| R · refugiados y partida | Las funciones de refugiados y de partida, una a una, sobre 30 partidas recién creadas; y las del día y de la noche a las que el piloto no llama directamente, con el estado puesto a mano |
| B · simulaciones | `nombreEstrategia` y `simularPartida` con cada estrategia (50 semillas, pidiendo y sin pedir a los adultos que se queden) y `runSim` entero. Y quince llamadas que no están en el original: tandas con otras opciones, estrategias que no son ninguna, la luz apagada, una partida de 0 días y dos tandas con el agua cambiada (`CONFIG.consumo.aguaPorPersona`, solo en memoria y en los dos núcleos a la vez), porque con las reglas tal cual las tablas no dan medianas ni porcentajes con decimales y el autojugador no muere nunca de sed |
| D · calendario y campaña | `fecha`, `diaDelBarco` y `esFinDeAnio` día a día durante dos años largos, `factorEstacion` y `runSimCampana`. Como ninguna partida simulada sale de la primavera con las reglas tal cual, también partidas con la horda sin crecer (`CONFIG.horda.porDia = 0`, solo en memoria y en los dos núcleos a la vez): campañas que pasan por las cuatro estaciones y cumplen el contrato, partidas infinitas que entran en el año 2, y la tabla de la campaña con ellas. Y un día fabricado de cada estación, con lluvia y sin ella, con su noche |

El bloque C del comparador del repo web (la migración de partidas antiguas) no existe aquí: en Godot no hay nada que migrar.

Los bloques A, B y D dicen al final por dónde han pasado, con las mismas líneas que `tools/comparar.cjs` del repo web: con
las mismas semillas tienen que salir iguales. Con 200 partidas: bloque A, 86.222 llamadas y 2.952 noches (despido 87,
hambre 6, sed 20, torre 87; los 10 eventos); bloque B, 708 llamadas (más las quince de aquí); bloque D, campañas con la
horda sin crecer «contrato 11, despido 1», el infinito llega al año 2 y 12 días fabricados de cada estación. Si el bloque D
dejara de llegar al final del año, o las tandas con el agua cambiada del bloque B dejaran de dar decimales o de acabar en
sed, lo dice y sale con 1.

El bloque G dice lo suyo: 20 partidas (semillas 5001 a 5020), 8.004 llamadas y 264 noches, con la partida guardada y
vuelta a cargar 8.002 veces (despido 8, hambre 1, sed 4, torre 7; los 10 eventos). Si el servidor no hubiera guardado y
cargado la partida, lo dice y sale con 1.

Las dos últimas líneas son la cobertura y el resultado:

```
Cobertura: llamadas directas a 62 de las 62 funciones que exporta Lumen (todas)
Idénticos: 101051 llamadas comparadas en 217.1 s.
```

Con 200 partidas tarda unos cuatro minutos (el núcleo web contra sí mismo, unos 12 segundos); de ellos, unos 40
segundos son del bloque G: una llamada con la partida entera guardada y cargada detrás cuesta el triple que sin ello.

- `--semillas N`: cuántas partidas juega el bloque A (por defecto, 200). Con pocas, el piloto puede no llegar a llamar a
  alguna función (la línea de cobertura dice cuáles); con 200 las llama todas. El bloque G juega 20 (o N, si N es menor).
- `--espera S`: segundos que se espera cada respuesta del servidor (por defecto, 30; a `runSim` y `runSimCampana`, que
  juegan 700 partidas de una vez y tardan unos 15 segundos, diez veces más). Si una no llega (un bucle sin fin en el núcleo
  portado, por ejemplo), dice a qué orden no ha contestado y sale con 2.
- `--hasta-no-portada`: ya no hace nada. Mientras duró el port servía para que lo que faltaba por portar no contara como
  fallo; ahora está todo portado, y que a `Lumen` le falte cualquier exportación del núcleo web es una diferencia, con la
  opción o sin ella. Se sigue admitiendo para que valgan las órdenes de antes.

Además de comparar, hay una cosa que el comparador no puede ver y mira el servidor antes de contestar: que los diccionarios
del estado tengan las claves como un objeto de JavaScript (todas de texto y, si alguna es un número entero, esas primero y de
menor a mayor). Si no, el servidor lo dice y el comparador lo da como diferencia.

## La simulación

```
godot --headless --no-header --path . --script res://pruebas/sim.gd
node tools/comparar-sim.cjs
```

`pruebas/sim.gd` es `tools/sim.cjs` del repo web con el núcleo portado: escribe la tabla de la simulación (cada estrategia
de luz, 100 partidas en el modo infinito con un tope de 300 días: cuánto duran, de qué caen, lo que ganan) y la de la
campaña (hasta qué estación llegan y cuántas acaban el año). Sale con 0, o con 1 si Godot da algún error mientras simula.

`comparar-sim.cjs` ejecuta las dos (la del repo web, con el núcleo de `referencia/`) y compara sus salidas **línea a
línea**: tienen que ser iguales salvo los milisegundos de las dos líneas que dicen cuánto se ha tardado. Escribe
`Idénticas: 24 líneas` y lo que ha tardado cada una, y sale con 0; si no, la primera línea distinta, y sale con 1. Es lo
mismo que hacer a mano

```
LUMEN_CORE=referencia/lumen-core-web-final.cjs node ../LUMEN/tools/sim.cjs
```

y comparar. (Sin `--no-header`, Godot escribe antes dos líneas suyas: su versión y una en blanco.)

Cuánto tarda cada una (medido dos veces el 2026-12-04, en la misma máquina):

| | `runSim` (700 partidas) | `runSimCampana` (700 partidas) | El proceso entero |
|---|---|---|---|
| Núcleo web (Node 24) | 0,46 s | 0,30 a 0,32 s | 0,9 s |
| Núcleo portado (Godot 4.7.2, GDScript) | 14,7 a 15,9 s | 14,8 a 16,1 s | 30,4 a 32,9 s |

GDScript va entre 30 y 50 veces más despacio que JavaScript en este trabajo. Para jugar no se nota (una partida entera
simulada son unos 20 milisegundos); para simular en serio el equilibrio, conviene saberlo.

## Para la fase G1: lo que la interfaz tiene que saber del núcleo

El núcleo está hecho para comportarse como el de la web, no para ser cómodo desde GDScript. Lo que sigue son las cosas
en las que es fácil equivocarse al usarlo desde una escena.

- **Qué se llama.** Dos fachadas, y nada más: `Lumen` (lo que exporta `src/core/index.ts`: las reglas) y `LumenUI` (lo
  que la interfaz web importa además, directamente de los módulos del núcleo: `porId`, `puedeActuar`,
  `rendimientoAccion`, `vendraOtroBarco`, `probQuedarse`, `tipoDe`, `presentacion`, `pasadoDe`, `examinadorDisponible`,
  `exp`, `factorTarea`, `esExclusiva`, `tieneFiebre`, `accionCurarGuardian`, `sig`, `pct`, `coma`, `chelines`, `enBalas`,
  `clamp`, `ao`, `ESTACION` y `RECURSO`; y `aTexto` y `deTexto`). La interfaz no necesita llamar a `Dia`, `Noche`,
  `Refugiados`… directamente. Dos nombres chocan con funciones de Godot: se escriben siempre con la clase delante
  (`LumenUI.exp(r)`, `LumenUI.clamp(v, a, b)`).
- **Guardar y cargar: `Partida.aTexto(S)` y `Partida.deTexto(texto)`** (o por `LumenUI`). `aTexto` da el estado en una
  línea de JSON; `deTexto` devuelve una partida idéntica (mismos valores bit a bit, mismos tipos, mismas claves en el
  mismo orden: seguir jugando con ella da lo mismo, tirada a tirada), o `{}` si el texto no es una partida guardada.
  **Nunca `JSON.stringify` y `JSON.parse` a secas:** al leer, Godot devuelve todos los números como `float` (la noche
  da un error en `S.dia % 3`, y cada intento estropea más la partida) y no siempre devuelve el mismo número con
  decimales que se escribió (`S.notoriedad`, `S.lampara`…: la partida se desviaría). Por eso en el texto los `float`
  van como `{"f64": "<8 bytes en hexadecimal>"}`. El núcleo no sabe de archivos, de ranuras ni de versiones (`deTexto`
  no mira `S.v`): eso es de la G1. Si `aTexto` devuelve `""` (hay algo en el estado que no cabe en un JSON: un fallo
  del programa, y Godot da un error), no hay que escribir nada encima de lo guardado. Con una partida larga (unos
  40 KB de texto), guardar son unos 4 ms y cargar, otros 4.
- **Una clave nueva en el estado se pone con `S["clave"] = valor`, nunca con `S.clave = valor`.** Leer `S.dia` y
  cambiar `S.dia = 5` va bien (la clave ya existe). Pero `S.nueva = 1` con una clave que no existe la crea como
  `StringName`, no como `String`: se puede leer igual, pero ya no es el estado del núcleo web (al guardar y cargar vuelve
  como `String`, y el comparador lo da por diferencia). `Js.claves_mal(S)` lo encuentra: devuelve `null` si todas las
  claves del estado están bien y, si no, dónde está la que falla (sirve en un `assert`).
- **«El mismo refugiado» se pregunta con `is_same(a, b)`, no con `a == b`.** En GDScript, `==` entre dos diccionarios
  compara lo que llevan dentro: dos refugiados distintos con los mismos datos son «iguales». Las funciones del núcleo
  devuelven los diccionarios de la partida, no copias (`LumenUI.porId(S, id)` es el de `S.refugiados`): cambiarlo es
  cambiar la partida. La posición de uno en una lista, con `Js.indice(lista, r)`.
- **Los números se escriben en pantalla con `Js.texto(x)`** (o con `LumenUI.sig`, `pct`, `coma` y `chelines`), nunca
  con `str(x)`, `"%s" % x` ni `"%d" % x`. Hay valores que en JavaScript se ven como enteros y aquí son `float`:
  `S.notoriedad`, las cifras `horda`, `defensa` y `notoriedad` de cada nota de `S.diario`, `S.fin.puntos`, lo que
  devuelve `puntuacion(S)`, y `puntos` y `luzMedia` de `resumenPartida`. `str(3.0)` escribe «3.0» y `"%d" % 2.7`
  escribe «2»; `Js.texto` escribe lo que escribiría JavaScript («3», «2.7»).
- **Los datos de las reglas no se tocan.** `Config.CONFIG` (`Lumen.CONFIG`), `Eventos.EVENTS`, `Textos.EXPERIENCIAS`,
  `Barco.ship` y el generador inyectado (`Azar.usarRng`) son `static var`: son de todo el programa, cualquiera puede
  cambiarlos y lo cambiado vale para todas las partidas hasta que se cierre. Tienen que poder cambiarse porque las
  pruebas lo hacen (el comparador y los escenarios cambian una cifra o inyectan un generador, y **lo dejan como
  estaba**); la interfaz no los cambia **nunca**: ni una cifra, ni una clave nueva, ni ordenar una de sus listas, ni
  `usarRng`. Ojo con lo que se recibe: `LumenUI.exp(r)` y `Lumen.CONFIG.luz.niveles` son los diccionarios y las listas
  de las reglas, no copias; para trastear con uno, `duplicate(true)`. (El resto de las tablas de `Textos` y
  `Noche.ORDEN_TAREAS` son `const`: Godot no deja cambiarlas.)
- **`runSim` y `runSimCampana` paran el programa unos 15 segundos cada una.** Juegan 700 partidas de una vez y en el hilo
  en que se las llama (en la web tardan menos de medio segundo). La página de simulación no se puede traer tal cual:
  o se lanza en un hilo (`Thread`; el núcleo son funciones `static` sobre diccionarios, pero comparte `CONFIG` y el
  generador inyectado: nada los puede cambiar mientras tanto), o se juega por tandas con `simularPartida` (unas pocas
  partidas por fotograma), o no se trae.
- **Cuánto tarda lo demás.** Una partida entera jugada por el autojugador, con su diario, unos 25 ms (42 días de
  media); un día entero con su noche, menos de 1 ms (0,6 ms); una fase, 0,13 ms (medido el 2026-12-04 con 40 partidas).
  El tiempo se va en el acceso a los diccionarios (cada `S.algo` es una búsqueda por clave), no en ninguna cuenta: para
  jugar no hay nada que optimizar.
- **Un error no corta nada.** GDScript no tiene excepciones: si una función del núcleo da un error de script (un
  argumento de un tipo que no espera: ver `docs/fallos-heredados.md`, «Lo que no se ha copiado»), Godot lo escribe,
  la función devuelve `null` y el programa sigue, quizá con la partida a medio cambiar. Con lo que la interfaz web le
  pasa al núcleo no hay ninguno (101.000 llamadas del comparador sin un solo error), y cuando algo no se puede hacer
  la función devuelve `false` y no toca nada, como en el original.

## Reglas del port

- Mismos nombres que en TypeScript (funciones, claves del estado y de `CONFIG`), aunque no sea el estilo de GDScript.
- El estado de la partida es un `Dictionary` con las mismas claves, en el mismo orden y con los mismos valores.
- No se reordena nada que cambie cuántas veces o en qué orden se tira del azar.
- Las operaciones de la tabla de `scripts/core/js.gd` se hacen siempre con `Js`, nunca con las de Godot: ninguna `/` entre
  dos enteros, ningún `round()`, ningún `sort_custom`, ningún `str()` de un número que vaya a un texto del juego.
- Lo que llega de fuera del núcleo y se usa como un sí o un no (`acoger`, `si`, `oferta`…) pasa por `Js.cierto`: en
  JavaScript, `[]` y `{}` valen por «sí» y `NaN`, por «no»; en GDScript, al revés.
- Lo que hace falta en más de un archivo y no es una regla (`Js.indice`, `Js.es_numero`, `Js.mismo_numero`,
  `Refugiados.nombres`) está en un solo sitio; ninguna clase llama a las funciones `_privadas` de otra.
- `scripts/core/` no sabe nada de escenas ni de nodos: solo funciones `static`.

## Cuatro cosas de Godot que conviene saber

- **El registro en archivo está apagado** en `project.godot` (`debug/file_logging`): el servidor del núcleo escribe en la
  salida estándar el estado entero de la partida en cada llamada, y Godot lo copiaría todo a `user://logs`. Cuando haya
  juego (fase G1) se decide si se vuelve a encender.
- **El lector de JSON de Godot no es exacto** con los números con decimales (se desvía en el último bit en uno de cada
  diez). Por eso los valores de prueba y lo que el comparador manda al servidor llevan esos números como sus 8 bytes en
  hexadecimal, y por eso una partida se guarda con `Partida.aTexto` (que los escribe así) y no con el JSON a secas. De
  Godot hacia fuera no hay problema.
- **Godot no deja leer la entrada estándar tal cual** (4.7.2, Windows): `OS.read_string_from_stdin` quita los saltos de
  línea del final de cada lectura, y `OS.read_buffer_from_stdin` devuelve el búfer entero sin decir cuánto ha leído, con
  restos de lecturas anteriores detrás. El servidor del núcleo se las arregla (lo explica la cabecera de
  `pruebas/servidor_nucleo.gd`), pero pide las órdenes en ASCII: el comparador escribe lo demás como `\uXXXX`.
- **Un script que da un error puede no terminar.** Lanzado con `--script`, si da un error antes de llegar a su `quit()`,
  Godot se queda abierto, sin escribir nada más. `pruebas.gd` y `sim.gd` cuentan los errores de Godot y llegan siempre a
  `quit()` (salen con 1 si ha habido alguno); un script nuevo debería hacer lo mismo.
