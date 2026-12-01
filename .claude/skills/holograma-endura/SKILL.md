---
name: holograma-endura
description: Mejorar cómo se ve y cómo se mueve el holograma 3D de la Cámara AI de Endura Strike (three.js r128 en index.html) — figura, brillo, efectos de golpe, piso, partículas, cámara, colores — midiendo antes y después con capturas y números de rendimiento. Úsala cuando el usuario pida un holograma más bonito, más realista, más fluido o con nuevos efectos. Para el conteo de golpes usa la skill camara-endura.
---

# Holograma Endura

El holograma vive en el bloque `<script id="cam27">` de `index.html`, dentro de `crear()`, y su CSS en `<style id="cam27css">` (`.cam2-holo`). Busca con Grep `HOLO`, `function crear`, `sombraDemo`, `cuadro()`. No leas el archivo entero (1,3 MB).

## Cómo está hecho

- **Un solo `THREE.WebGLRenderer`** para toda la visita (`HOLO.r`). `abrirCam2` lo crea la primera vez o lo reanuda; `cerrarCam2` pone `HOLO.on = false` y el bucle se detiene. Nunca crees otro renderizador ni otra escena: el Cronómetro ya usa un contexto y los teléfonos tienen pocos.
- **three.js carga con `defer`**: crea todo dentro de `crear()`, nunca al nivel superior del script.
- **Dos estilos**: `HOLO.estilo('holo' | 'real')`. Holograma = aditivo y transparente (Cámara AI siempre). Realista = opaco, con luz de estudio fija a la cámara, brillo, borde menta y sombra en el piso; piel `PIEL`, short rojo, pretina blanca, guantes rojos, zapatillas oscuras (4.º argumento de `mat()`); codos y rodillas del grosor del miembro. El holograma es el estilo por defecto en todos lados (el usuario lo prefiere: lo que quiere mejorar es la forma del cuerpo, no el color); el realista es opcional con el botón "Realista" (`localStorage.es_holo_estilo`). Las mejoras de forma (músculos, articulaciones que se funden, cuello) van en los dos estilos. Cada estilo es un programa aparte (`defines: { REAL: 1 }`): **no pongas condiciones por píxel en el shader**, en el navegador de pruebas duplicaron el tiempo por cuadro.
- **Material holográfico**: `mat(color, k, l)`; `l` = luz suave desde arriba que marca el relieve (pecho, abdominales). Las normales van con `normalMatrix`, porque las piezas se escalan distinto en cada eje. Un `ShaderMaterial` (`VS`/`FS` en `crear()`) con borde brillante (fresnel), líneas de escaneo y parpadeo, mezcla aditiva y `depthWrite:false`. El uniform `t` (tiempo) es un solo objeto compartido por todos los materiales.
- **Cuerpo**: brazos, piernas y torso son `LatheGeometry` con perfil de músculo (`FORMAS`), escalados y orientados por `hueso(m, a, b, radio)`; el tronco es una sola malla esculpida (`tronco()`: espalda en V, pectorales, esternón, abdominales, oblicuos, serrato, la "V" de la cadera, columna, omóplatos, dorsales; arriba se redondea para no sobresalir del hombro; escala = ancho de hombros × largo del tronco × 1) y sigue la base del tronco. Short de boxeo rojo (`pelvis` con forma `cadera`, dos `pernera` y una `pretina` menta). Cabeza realista (`cabezaGeo()`: mandíbula, mentón, nariz, pómulos, cejas, cuencas de los ojos, orejas y nuca) que gira con el tronco (hombros, columna; `ejeZ` apunta a la espalda, el frente es `-ejeZ`). Brazos y piernas son `musculo(tipo)`: sección no redonda (bíceps adelante y tríceps atrás con hombro incluido, antebrazo ancho y muñeca plana, cuádriceps, pantorrilla atrás), con las puntas cerradas en cúpula (un tubo abierto deja "alas" en los hombros) y orientados con `huesoF()` para que el frente del músculo mire al lado correcto (brazos: plano del codo; piernas: frente del cuerpo). Guantes = grupo de puño, pulgar, muñequera y vendas (`mVenda`) orientado con el antebrazo. Pies esculpidos (`pieGeo()`: talón, empeine, planta y dedos; suela en y = 0, frente = -z). Estelas = cinta aditiva de 10 puntos por guante, visible solo con velocidad o golpe. `HUESOS` = [desde, hasta, grosor, forma].
- **Dos lugares, un renderizador**: `#cam2-holo` (Cámara AI) y `#tec3d-holo`, el **entrenador** de Boxeo (escenario grande, pantalla completa con `entPantalla()`). En Boxeo, `CAJAS` + un `IntersectionObserver` montan el canvas cuando el entrenador está a la vista. `HOLO.modo` = `tecnica` o `combo` (`HOLO.entCombo`). Paso a paso: `HOLO.fases` = {stops, textos, partes}; `conParadas()` detiene la animación `PARADA` s en cada parada; `HOLO.alFase(i)` / `HOLO.alPaso(i)` escriben la explicación (debajo de la figura, para no taparla) y `HOLO.marcar([índices])` pone anillos en la parte del cuerpo (`PARTES`, `GUARDIA_PASOS`). `comboPose(seq, t)` encadena técnicas.
- **Golpes animados**: la guardia y los golpes se arman con `poseDe(P, manoIzq, manoDer)`: pocos parámetros (`r` giro del torso, `d` flexión de rodillas, `f` inclinación, `l` lateral, `piv` pivote del pie de atrás) y cinemática inversa de dos huesos (`ik`) para brazos y piernas, que siempre conservan su largo. `GOLPES` tiene 11 golpes en tres familias (rectos, cruzados = hook, ganchos = uppercut) y `DEF` 13 defensas en cuatro (esquivas, agachadas, bloqueos, pasos); `MODOS` dice qué familias van en Golpes y en Defensa. Parámetros extra para defensas: `tx`/`tz` mueven todo el cuerpo, `lx lz ly`/`rx rz ry` los pies, `gp` gira sobre el pie de adelante, `hl` sube el hombro; cada fotograma clave da los parámetros y el puño respecto a la nariz más hacia dónde apunta el codo. `golpeTecnica(tipo, t)` interpola y lanza `HOLO.golpe` en el impacto. La zurda se refleja con `ESPEJO`. `HOLO.lento` va a 0,35×; `HOLO.pausa` congela (para capturas: `HOLO.pausa = true; HOLO._tt = 1.06`).
- **Detalles del golpe** (entrenador): `muestraTrayectoria(tipo)` recorre el golpe sin efectos (`golpeTecnica(..., muestra=true)`) y `HOLO.trayectoria()` dibuja un tubo del color del golpe, siempre encima, con un blanco un poco más allá del impacto (puño en golpes, cabeza en defensas, pie en pasos). El puño gira hasta ~80° al estirarse (palma abajo en los rectos). En el paso a paso la cámara se acerca a la parte marcada (`desPos`/`desLook`, `HOLO.enfocar = false` lo apaga).
- **Movimiento**: `ritmo()` da vida a la guardia (rebote sobre la punta de los pies, peso de un pie al otro, torso y manos) y se apaga cerca de la acción. Curvas por tramo: hacia el impacto `explosivo` (sale disparado y se pasa un poco), regreso a guardia `vuelta` (más pausado), el resto `rapido`/`suave`. Los combos pasan la fase total para que el ritmo no salte.
- **Efectos del golpe**: `HOLO.golpe(lado, potencia, tipo)` pinta la estela y la onda con `COLOR_GOLPE` (rectos: jab menta, recto blanco; cruzados ámbar; ganchos violeta; también `cross`/`hook`/`uppercut` del detector) y sacude la cámara un instante (`HOLO._sacude`). Luz bajo cada pie (`luzPie`) que se apaga al levantarlo. `HOLO.armar()` hace que el holograma se arme de pies a cabeza (uniform `ap` en el shader) al abrir la cámara o al mudarse de caja.
- **Pose**: `HOLO.pose(worldLandmarks)` fija la meta. Cada cuadro `cuadro()` suaviza hacia la meta (k = 0,45). Sin pose real por 700 ms, `sombraDemo(t)` hace sombra (jab y cross alternados).
- **Escena**: piso con rejilla (textura de canvas), haz de proyector (cilindro abierto con shader), 90 partículas que suben, 4 ondas de impacto reutilizables (`HOLO.golpe(lado, potencia)`).
- **Espejo**: `aHolo` invierte x, y, z para que el holograma se vea como tu imagen en la cámara.

## Presupuesto (no lo superes)

| Medida | Ahora | Límite |
|---|---|---|
| Contextos WebGL al abrir/cerrar 4 veces | 1 | 1 |
| Llamadas de dibujo por cuadro | 36 (sin estela) | 45 |
| Triángulos | ~12.750 | 15.000 |
| Tiempo por cuadro (mediana, escritorio sin GPU) | 16,7 ms | 17 ms |
| `pixelRatio` | máx. 1,5 | 1,5 |

- El holograma compite con MediaPipe por la GPU del teléfono. Nada de posprocesado (bloom, `EffectComposer`), sombras ni luces dinámicas: el brillo se logra con el shader y la mezcla aditiva.
- Reutiliza geometrías y materiales. Nada de `new THREE.Vector3()`, `.clone()`, `querySelector` ni escrituras al DOM dentro de `cuadro()`.

## Cómo trabajar

1. **Mide antes.** Consigue three.js si la red bloquea cdnjs: `npm pack three@0.128.0` y extrae `package/build/three.min.js`.
   ```bash
   node .claude/skills/holograma-endura/scripts/holo-capturas.js index.html --three ruta/three.min.js --out capturas-antes
   ```
   Saca `1-demo`, `2-golpe`, `3-en-vivo`, `4-girado`, `5-reducido` e imprime las medidas. Sale con código 1 si hay más de un contexto WebGL, si con movimiento reducido algo se mueve solo, o si hay errores.
2. **Mira las capturas** antes de cambiar nada y decide qué mejorar mirando la imagen, no el código.
3. Cambia **una cosa a la vez** con reemplazos exactos (script de Python con `assert s.count(viejo) == 1`).
4. **Mide después** con `--out capturas-despues`, compara las imágenes lado a lado y revisa que las medidas sigan dentro del presupuesto.
5. Corre también `node .claude/skills/camara-endura/scripts/test-camara.js index.html --three ...` para confirmar que el detector sigue igual.
6. Muestra al usuario las capturas de antes y después.

## Reglas de diseño

- Holograma: cuerpo en menta `#63e6be`, juntas en menta claro `#9ff5dc`, guantes en rojo `#ff453a`, fondo negro; el blanco solo como destello del golpe. Realista: piel, short y guantes rojos, borde de luz menta como sello de la marca.
- Sin emojis ni texto dentro del 3D. La etiqueta "Holograma · demo / en vivo" es HTML y solo se escribe cuando cambia.
- Respeta `prefers-reduced-motion` y la clase `sin-movimiento`: con cualquiera de los dos, la demo queda en guardia quieta, sin ondas, partículas ni giro. El holograma sí sigue a la persona si hay cámara.
- En la Cámara AI el holograma es grande solo con la cámara apagada; encendida va en una ventanita de 116×170 en la esquina, para no tapar a la persona ni competir con MediaPipe.
- Debe verse bien de frente y girado: revisa siempre `4-girado.png`.

## Ideas de mejora, de más a menos impacto

1. ~~Silueta más humana~~, ~~guantes con forma~~, ~~estela del golpe~~, ~~color por tipo de golpe~~, ~~holograma que se arma~~ y ~~luz bajo los pies~~: hechas.
4. **Color según el tipo de golpe**: jab menta, cross blanco, gancho ámbar, uppercut violeta. `HOLO.golpe` ya recibe el lado; pásale también el tipo desde `emitir()` en el detector.
5. **Holograma que se arma al abrir**: las líneas de escaneo suben de los pies a la cabeza en ~0,8 s (un uniform `aparece` en el shader que recorta por altura).
6. **Interferencia breve**: al recibir la primera pose real, 150 ms de desfase horizontal en el shader para marcar el paso de demo a en vivo.
7. **Sombra de suelo**: una mancha más brillante en el piso bajo cada pie, que sigue a los tobillos.

Antes de dar por buena cualquiera de estas mejoras, compara capturas de antes y después y vuelve a medir.
