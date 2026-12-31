# Pixelator

**Un cuarto oscuro que revela tus fotos en pixel art.** Sube una foto, usa la cámara o métete en el fotomatón. Nada sale de tu equipo.

**[Pruébalo en el navegador](https://pablo7843.github.io/pixelator/)** · [English](README.md)

![Cinco canicas, mitad foto y mitad pixel art con contorno a tinta, en un cuarto oscuro pixelado](docs/app.es.png)

El motor está escrito en [Blood](https://github.com/anomalyco/blood), un lenguaje muy joven, y compilado a WebAssembly. Sin servidor, sin framework y sin dependencias.

## Qué hace

- **Trece carretes.** Colores sacados de tu foto, máquinas antiguas (Game Boy, NES, C64, ZX Spectrum, CGA, PICO-8), clásicos del cuarto oscuro y los colores reales de las cuentas Hama.
- **Cinco tramados**, del color liso al polvo fino.
- **Encuadre** para avatares, fondos de móvil y pantallas: arrastra, usa la rueda o pellizca.
- **Aspecto de dibujado a mano**: quita píxeles sueltos y marca el contorno, suave o a tinta.
- **Cámara en directo**, ya en píxeles.
- **Descarga en PNG**, hasta 16 veces más grande y con los píxeles nítidos.

![El mismo ocaso en ocho carretes](docs/films.png)

## El fotomatón

![Una tira de cuatro fotos con la fecha, recién revelada](docs/booth.es.png)

Cuenta atrás, cuatro fotos y una tira con la fecha que sale de la cubeta. Las cuatro se revelan juntas para que compartan colores, y después aún puedes cambiar el carrete, la luz o la forma.

## De la pantalla a la mesa

![Una plantilla de cuentas Hama: la lista de la compra y una placa numerada](docs/pattern.png)

Imprime plantillas para cuentas Hama y punto de cruz: una portada con cuántas piezas necesitas de cada color y después la cuadrícula numerada. Las placas de cuentas salen a tamaño real, una por hoja, con el código de cada bolsa. Los colores en pantalla son aproximados.

## Cómo funciona el motor

Cada foto pasa por `motor/main.blood` en este orden:

1. **Reducir**: hace la media de cada bloque de la foto en luz lineal, para que los detalles claros no se apaguen.
2. **Ajustar** brillo, contraste y color.
3. **Elegir los colores** con k-means en Oklab, un espacio de color donde las distancias se parecen a lo que ve el ojo.
4. **Buscar los bordes**, antes de que el tramado llene la imagen de puntos.
5. **Pintar** cada píxel con el color más cercano del carrete, con tramado ordenado o por difusión de error.
6. **Limpiar y entintar**: fuera píxeles sueltos, dentro contornos, siempre con colores del carrete.

En mi ordenador, con Node, una foto de 12 megapíxeles tarda unos 34 ms la primera vez y 4 ms en cada cambio posterior.

## Ponerlo en marcha

Sirve cualquier servidor estático:

```sh
python -m http.server 4173 --directory web
```

El motor compilado está en el repositorio. Para volver a compilarlo hacen falta Blood 0.0.26 y LLVM (`clang` y `wasm-ld`):

```sh
sh build.sh
```

Blood es pre-alpha y cambia deprisa: otra versión puede no compilar este código.

## Pruebas

```sh
node --test test/*.test.mjs    # el motor compilado, las plantillas y el fotomatón
cd motor && blood test         # el motor por dentro
```

## Cómo está hecho

| | |
| --- | --- |
| `motor/` | El motor, en Blood |
| `web/motor.js` | El puente entre la página y el motor |
| `web/app.js` | Fotos, cámara, fotomatón y mandos |
| `web/scene.js`, `web/kit.js` | El cuarto oscuro, dibujado en un canvas |
| `web/samples.js` | Las fotos de muestra, calculadas en vez de descargadas |
| `web/booth.js`, `web/template.js` | La hoja del fotomatón y las plantillas para imprimir |

## Créditos

Licencia MIT. Los colores de las cuentas vienen de [maxcleme/beadcolors](https://github.com/maxcleme/beadcolors) ([MIT](web/HAMA-LICENSE.txt)). Fuentes: [VT323](web/fonts/vt323-LICENSE.txt) y [PC Sec Head](web/fonts/pcsec-head-OFL.txt). Hama es una marca de su propietario; este proyecto no tiene relación con ella.

## Autor

Hecho por **Pablo Climent**, desarrollador full-stack especializado en ciberseguridad. Más proyectos en [mi portfolio](https://pcliment.is-a.dev/es/) · [LinkedIn](https://www.linkedin.com/in/pabloclimentsanfelix) · [GitHub](https://github.com/pablo7843)
