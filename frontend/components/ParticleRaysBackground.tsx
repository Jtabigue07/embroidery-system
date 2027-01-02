import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';

export type ParticleRaysBackgroundHandle = {
  interactAt: (x: number, y: number) => void;
};

type WebViewController = {
  injectJavaScript: (script: string) => unknown;
};

const isWebViewController = (value: unknown): value is WebViewController =>
  typeof value === 'object' &&
  value !== null &&
  'injectJavaScript' in value &&
  typeof value.injectJavaScript === 'function';

const PARTICLE_RAYS_HTML = String.raw`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
    />
    <style>
      html,
      body {
        width: 100%;
        height: 100%;
        margin: 0;
        overflow: hidden;
        background: transparent !important;
      }

      .particle-rays {
        display: block;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
    </style>
  </head>
  <body>
    <canvas class="particle-rays" aria-hidden="true"></canvas>
    <script>
      (function () {
        'use strict';

        var CONFIG = {
          color: '#ec4899',
          particleColor: '#ffffff',
          angle: 0,
          spread: 1.3,
          particleCount: 6000,
          sparkle: 1,
          rippleStrength: 0.3,
          intro: true,
          intensity: 1.25,
          length: 1,
          originX: 0.5,
          rayCount: 12,
          particleSize: 3.0,
          speed: 0.95,
          hoverRadius: 0.16,
          rippleSpeed: 1,
          introDuration: 1.6,
          lightMode: false
        };

        var canvas = document.querySelector('.particle-rays');
        var gl = canvas.getContext('webgl2', {
          alpha: true,
          antialias: false,
          premultipliedAlpha: false,
          preserveDrawingBuffer: false
        });

        function post(message) {
          if (
            window.ReactNativeWebView &&
            typeof window.ReactNativeWebView.postMessage === 'function'
          ) {
            window.ReactNativeWebView.postMessage(message);
          }
        }

        if (!gl) {
          post('webgl-unavailable');
          return;
        }

        var rayVertexSource = '#version 300 es\n' +
          'in vec2 aPosition;\n' +
          'out vec2 vUv;\n' +
          'void main() {\n' +
          '  vUv = aPosition * 0.5 + 0.5;\n' +
          '  gl_Position = vec4(aPosition, 0.0, 1.0);\n' +
          '}\n';

        var rayFragmentSource = '#version 300 es\n' +
          'precision highp float;\n' +
          'in vec2 vUv;\n' +
          'out vec4 outColor;\n' +
          'uniform vec2 uResolution;\n' +
          'uniform vec2 uPointer;\n' +
          'uniform vec2 uRippleCenter;\n' +
          'uniform vec3 uColor;\n' +
          'uniform float uTime;\n' +
          'uniform float uIntro;\n' +
          'uniform float uIntensity;\n' +
          'uniform float uAngle;\n' +
          'uniform float uSpread;\n' +
          'uniform float uLength;\n' +
          'uniform float uOriginX;\n' +
          'uniform float uRayCount;\n' +
          'uniform float uHoverRadius;\n' +
          'uniform float uRippleAge;\n' +
          'uniform float uRippleSpeed;\n' +
          'uniform float uRippleStrength;\n' +
          'uniform float uHasPointer;\n' +
          'uniform float uLightMode;\n' +
          'void main() {\n' +
          '  float aspect = uResolution.x / max(uResolution.y, 1.0);\n' +
          '  vec2 origin = vec2(uOriginX, 1.0);\n' +
          '  vec2 rayVector = vec2((vUv.x - origin.x) * aspect, vUv.y - origin.y);\n' +
          '  float distanceFromOrigin = length(rayVector);\n' +
          '  float direction = atan(rayVector.y, rayVector.x);\n' +
          '  float rays = 0.0;\n' +
          '  float rayWidth = max(0.012, uSpread / max(uRayCount, 1.0) * 0.42);\n' +
          '  for (int index = 0; index < 12; index++) {\n' +
          '    float normalizedIndex = float(index) / max(uRayCount - 1.0, 1.0) - 0.5;\n' +
          '    float rayAngle = -1.5707963 + uAngle + normalizedIndex * uSpread;\n' +
          '    float angleDelta = abs(atan(sin(direction - rayAngle), cos(direction - rayAngle)));\n' +
          '    float beam = exp(-pow(angleDelta / rayWidth, 2.0));\n' +
          '    float flicker = 0.82 + 0.18 * sin(uTime * 0.7 + float(index) * 1.31);\n' +
          '    rays += beam * flicker;\n' +
          '  }\n' +
          '  float reach = max(0.1, uLength * 1.55);\n' +
          '  float rayFalloff = pow(max(0.0, 1.0 - distanceFromOrigin / reach), 0.7);\n' +
          '  float hover = 0.0;\n' +
          '  if (uHasPointer > 0.5) {\n' +
          '    vec2 hoverDelta = (vUv - uPointer) * vec2(aspect, 1.0);\n' +
          '    hover = exp(-pow(length(hoverDelta) / max(uHoverRadius, 0.001), 2.0));\n' +
          '  }\n' +
          '  float ripple = 0.0;\n' +
          '  if (uRippleAge >= 0.0 && uRippleAge < 2.5) {\n' +
          '    vec2 rippleDelta = (vUv - uRippleCenter) * vec2(aspect, 1.0);\n' +
          '    float ringRadius = uRippleAge * uRippleSpeed * 0.42;\n' +
          '    float ring = exp(-pow((length(rippleDelta) - ringRadius) / 0.018, 2.0));\n' +
          '    ripple = ring * exp(-uRippleAge * 1.25) * uRippleStrength;\n' +
          '  }\n' +
          '  float intro = smoothstep(0.0, 1.0, uIntro);\n' +
          '  float modeScale = uLightMode > 0.5 ? 0.72 : 1.0;\n' +
          '  float alpha = (rays * rayFalloff * 0.12 + hover * 0.055 + ripple * 0.25) * uIntensity * modeScale * intro;\n' +
          '  vec3 color = mix(uColor, vec3(1.0), clamp(hover * 0.4, 0.0, 0.4));\n' +
          '  outColor = vec4(color, clamp(alpha, 0.0, 0.42));\n' +
          '}\n';

        var particleVertexSource = '#version 300 es\n' +
          'precision highp float;\n' +
          'in vec2 aPosition;\n' +
          'in float aSeed;\n' +
          'in float aSize;\n' +
          'uniform float uTime;\n' +
          'uniform float uSpeed;\n' +
          'uniform float uParticleSize;\n' +
          'uniform float uPixelRatio;\n' +
          'uniform float uSparkle;\n' +
          'uniform float uIntro;\n' +
          'uniform float uHasPointer;\n' +
          'uniform vec2 uPointerNdc;\n' +
          'out float vAlpha;\n' +
          'void main() {\n' +
          '  float phase = aSeed * 6.2831853;\n' +
          '  vec2 position = aPosition + vec2(sin(uTime * 0.22 * uSpeed + phase), cos(uTime * 0.17 * uSpeed + phase * 1.7)) * 0.004;\n' +
          '  if (uHasPointer > 0.5) {\n' +
          '    vec2 away = position - uPointerNdc;\n' +
          '    float distanceToPointer = length(away);\n' +
          '    float influence = exp(-distanceToPointer * 8.0) * 0.012;\n' +
          '    position += normalize(away + vec2(0.0001)) * influence;\n' +
          '  }\n' +
          '  float twinkle = 1.0 + uSparkle * 0.35 * sin(uTime * 2.4 * uSpeed + phase);\n' +
          '  gl_Position = vec4(position, 0.0, 1.0);\n' +
          '  gl_PointSize = max(1.25, aSize * uParticleSize * uPixelRatio * twinkle);\n' +
          '  vAlpha = (0.24 + 0.5 * aSeed) * (0.8 + 0.2 * twinkle) * uIntro;\n' +
          '}\n';

        var particleFragmentSource = '#version 300 es\n' +
          'precision highp float;\n' +
          'in float vAlpha;\n' +
          'uniform vec3 uParticleColor;\n' +
          'out vec4 outColor;\n' +
          'void main() {\n' +
          '  float radius = length(gl_PointCoord - vec2(0.5));\n' +
          '  float glow = 1.0 - smoothstep(0.04, 0.5, radius);\n' +
          '  float core = 1.0 - smoothstep(0.02, 0.28, radius);\n' +
          '  vec3 color = mix(vec3(0.93, 0.28, 0.6), uParticleColor, core);\n' +
          '  outColor = vec4(color, glow * vAlpha * 0.75);\n' +
          '}\n';

        function compileShader(type, source) {
          var shader = gl.createShader(type);
          if (!shader) {
            return null;
          }
          gl.shaderSource(shader, source);
          gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            gl.deleteShader(shader);
            return null;
          }
          return shader;
        }

        function createProgram(vertexSource, fragmentSource) {
          var vertexShader = compileShader(gl.VERTEX_SHADER, vertexSource);
          var fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
          if (!vertexShader || !fragmentShader) {
            if (vertexShader) gl.deleteShader(vertexShader);
            if (fragmentShader) gl.deleteShader(fragmentShader);
            return null;
          }

          var program = gl.createProgram();
          if (!program) {
            gl.deleteShader(vertexShader);
            gl.deleteShader(fragmentShader);
            return null;
          }
          gl.attachShader(program, vertexShader);
          gl.attachShader(program, fragmentShader);
          gl.linkProgram(program);
          gl.deleteShader(vertexShader);
          gl.deleteShader(fragmentShader);
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.deleteProgram(program);
            return null;
          }
          return program;
        }

        var rayProgram = createProgram(rayVertexSource, rayFragmentSource);
        var particleProgram = createProgram(particleVertexSource, particleFragmentSource);
        if (!rayProgram || !particleProgram) {
          post('webgl-shader-error');
          return;
        }

        var quadBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 3, -1, -1, 3]),
          gl.STATIC_DRAW
        );

        var particleData = new Float32Array(CONFIG.particleCount * 4);
        for (var particleIndex = 0; particleIndex < CONFIG.particleCount; particleIndex += 1) {
          var offset = particleIndex * 4;
          particleData[offset] = Math.random() * 2 - 1;
          particleData[offset + 1] = Math.random() * 2 - 1;
          particleData[offset + 2] = Math.random();
          particleData[offset + 3] = 0.65 + Math.random() * 0.8;
        }

        var particleBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, particleData, gl.STATIC_DRAW);

        var startTime = performance.now() / 1000;
        var rippleStart = -1;
        var pointerX = 0.5;
        var pointerY = 0.0;
        var hasPointer = 0;
        var pixelRatio = 1;
        var frameRequest = 0;
        var reducedMotion = Boolean(
          window.matchMedia &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        );

        function resizeCanvas() {
          var bounds = canvas.getBoundingClientRect();
          pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
          var width = Math.max(1, Math.round(bounds.width * pixelRatio));
          var height = Math.max(1, Math.round(bounds.height * pixelRatio));
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
            gl.viewport(0, 0, width, height);
          }
        }

        function updateInteraction(x, y, isClick) {
          pointerX = Math.min(1, Math.max(0, x));
          pointerY = 1 - Math.min(1, Math.max(0, y));
          hasPointer = 1;
          if (isClick) {
            rippleStart = performance.now() / 1000 - startTime;
          }
        }

        window.__particleRaysNativeInteract = function (x, y) {
          updateInteraction(x, y, true);
        };

        window.addEventListener('pointermove', function (event) {
          updateInteraction(
            event.clientX / Math.max(window.innerWidth, 1),
            event.clientY / Math.max(window.innerHeight, 1),
            false
          );
        }, { passive: true });
        window.addEventListener('pointerdown', function (event) {
          updateInteraction(
            event.clientX / Math.max(window.innerWidth, 1),
            event.clientY / Math.max(window.innerHeight, 1),
            true
          );
        }, { passive: true });

        var hex = CONFIG.color.replace('#', '');
        var color = [
          parseInt(hex.substring(0, 2), 16) / 255,
          parseInt(hex.substring(2, 4), 16) / 255,
          parseInt(hex.substring(4, 6), 16) / 255
        ];
        var particleHex = CONFIG.particleColor.replace('#', '');
        var particleColor = [
          parseInt(particleHex.substring(0, 2), 16) / 255,
          parseInt(particleHex.substring(2, 4), 16) / 255,
          parseInt(particleHex.substring(4, 6), 16) / 255
        ];

        function setRayUniforms(program, elapsed, intro) {
          gl.uniform2f(gl.getUniformLocation(program, 'uResolution'), canvas.width, canvas.height);
          gl.uniform2f(gl.getUniformLocation(program, 'uPointer'), pointerX, pointerY);
          gl.uniform2f(gl.getUniformLocation(program, 'uRippleCenter'), pointerX, pointerY);
          gl.uniform3fv(gl.getUniformLocation(program, 'uColor'), color);
          gl.uniform1f(gl.getUniformLocation(program, 'uTime'), elapsed);
          gl.uniform1f(gl.getUniformLocation(program, 'uIntro'), intro);
          gl.uniform1f(gl.getUniformLocation(program, 'uIntensity'), CONFIG.intensity);
          gl.uniform1f(gl.getUniformLocation(program, 'uAngle'), CONFIG.angle);
          gl.uniform1f(gl.getUniformLocation(program, 'uSpread'), CONFIG.spread);
          gl.uniform1f(gl.getUniformLocation(program, 'uLength'), CONFIG.length);
          gl.uniform1f(gl.getUniformLocation(program, 'uOriginX'), CONFIG.originX);
          gl.uniform1f(gl.getUniformLocation(program, 'uRayCount'), CONFIG.rayCount);
          gl.uniform1f(gl.getUniformLocation(program, 'uHoverRadius'), CONFIG.hoverRadius);
          gl.uniform1f(gl.getUniformLocation(program, 'uRippleAge'), rippleStart < 0 ? -1 : elapsed - rippleStart);
          gl.uniform1f(gl.getUniformLocation(program, 'uRippleSpeed'), CONFIG.rippleSpeed);
          gl.uniform1f(gl.getUniformLocation(program, 'uRippleStrength'), CONFIG.rippleStrength);
          gl.uniform1f(gl.getUniformLocation(program, 'uHasPointer'), hasPointer);
          gl.uniform1f(gl.getUniformLocation(program, 'uLightMode'), CONFIG.lightMode ? 1 : 0);
        }

        function drawFrame(timestamp) {
          if (document.hidden) {
            return;
          }
          resizeCanvas();
          var elapsed = reducedMotion ? 0 : timestamp / 1000 - startTime;
          var intro = !CONFIG.intro || reducedMotion
            ? 1
            : Math.min(1, elapsed / CONFIG.introDuration);

          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.enable(gl.BLEND);
          gl.blendFuncSeparate(
            gl.SRC_ALPHA,
            gl.ONE_MINUS_SRC_ALPHA,
            gl.ONE,
            gl.ONE_MINUS_SRC_ALPHA
          );

          gl.useProgram(rayProgram);
          gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
          var quadPosition = gl.getAttribLocation(rayProgram, 'aPosition');
          gl.enableVertexAttribArray(quadPosition);
          gl.vertexAttribPointer(quadPosition, 2, gl.FLOAT, false, 0, 0);
          setRayUniforms(rayProgram, elapsed, intro);
          gl.drawArrays(gl.TRIANGLES, 0, 3);

          gl.useProgram(particleProgram);
          gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffer);
          var particlePosition = gl.getAttribLocation(particleProgram, 'aPosition');
          var particleSeed = gl.getAttribLocation(particleProgram, 'aSeed');
          var particleSize = gl.getAttribLocation(particleProgram, 'aSize');
          gl.enableVertexAttribArray(particlePosition);
          gl.enableVertexAttribArray(particleSeed);
          gl.enableVertexAttribArray(particleSize);
          gl.vertexAttribPointer(particlePosition, 2, gl.FLOAT, false, 16, 0);
          gl.vertexAttribPointer(particleSeed, 1, gl.FLOAT, false, 16, 8);
          gl.vertexAttribPointer(particleSize, 1, gl.FLOAT, false, 16, 12);
          gl.uniform1f(gl.getUniformLocation(particleProgram, 'uTime'), elapsed);
          gl.uniform1f(gl.getUniformLocation(particleProgram, 'uSpeed'), CONFIG.speed);
          gl.uniform1f(gl.getUniformLocation(particleProgram, 'uParticleSize'), CONFIG.particleSize);
          gl.uniform1f(gl.getUniformLocation(particleProgram, 'uPixelRatio'), pixelRatio);
          gl.uniform1f(gl.getUniformLocation(particleProgram, 'uSparkle'), CONFIG.sparkle);
          gl.uniform1f(gl.getUniformLocation(particleProgram, 'uIntro'), intro);
          gl.uniform1f(gl.getUniformLocation(particleProgram, 'uHasPointer'), hasPointer);
          gl.uniform2f(
            gl.getUniformLocation(particleProgram, 'uPointerNdc'),
            pointerX * 2 - 1,
            pointerY * 2 - 1
          );
          gl.uniform3fv(gl.getUniformLocation(particleProgram, 'uParticleColor'), particleColor);
          gl.drawArrays(gl.POINTS, 0, CONFIG.particleCount);

          if (!reducedMotion) {
            frameRequest = window.requestAnimationFrame(drawFrame);
          }
        }

        var resizeObserver = null;
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(resizeCanvas);
          resizeObserver.observe(canvas);
        } else {
          window.addEventListener('resize', resizeCanvas, { passive: true });
        }

        document.addEventListener('visibilitychange', function () {
          if (document.hidden) {
            window.cancelAnimationFrame(frameRequest);
          } else if (!reducedMotion) {
            frameRequest = window.requestAnimationFrame(drawFrame);
          }
        });

        resizeCanvas();
        frameRequest = window.requestAnimationFrame(drawFrame);
      })();
    </script>
  </body>
</html>`;

const ParticleRaysBackground = forwardRef<
  ParticleRaysBackgroundHandle,
  object
>(function ParticleRaysBackground(_props, forwardedRef) {
  const [failed, setFailed] = useState(false);
  const webViewRef = useRef<WebViewController | null>(null);
  const webViewLoadedRef = useRef(false);
  const pendingInteractionRef = useRef<{ x: number; y: number } | null>(null);

  const injectInteraction = useCallback((x: number, y: number) => {
    webViewRef.current?.injectJavaScript(
      'window.__particleRaysNativeInteract&&window.__particleRaysNativeInteract(' +
        x +
        ',' +
        y +
        ');true;'
    );
  }, []);

  const attachWebViewRef = useCallback((instance: unknown) => {
    webViewRef.current = isWebViewController(instance) ? instance : null;
  }, []);

  const handleLoadEnd = useCallback(() => {
    webViewLoadedRef.current = true;
    const pendingInteraction = pendingInteractionRef.current;
    if (pendingInteraction) {
      pendingInteractionRef.current = null;
      injectInteraction(pendingInteraction.x, pendingInteraction.y);
    }
  }, [injectInteraction]);

  useImperativeHandle(
    forwardedRef,
    () => ({
      interactAt: (x, y) => {
        const safeX = Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0));
        const safeY = Math.min(1, Math.max(0, Number.isFinite(y) ? y : 0));
        if (!webViewRef.current || !webViewLoadedRef.current) {
          pendingInteractionRef.current = { x: safeX, y: safeY };
          return;
        }
        injectInteraction(safeX, safeY);
      },
    }),
    [injectInteraction]
  );

  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    if (
      event.nativeEvent.data === 'webgl-unavailable' ||
      event.nativeEvent.data === 'webgl-shader-error'
    ) {
      setFailed(true);
    }
  }, []);

  if (Platform.OS === 'web' || failed) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.container}>
      <WebView
        ref={attachWebViewRef}
        source={{ html: PARTICLE_RAYS_HTML }}
        originWhitelist={['*']}
        javaScriptEnabled
        scrollEnabled={false}
        bounces={false}
        androidLayerType="hardware"
        backgroundColor="transparent"
        style={styles.webView}
        onMessage={handleMessage}
        onLoadEnd={handleLoadEnd}
        onError={() => setFailed(true)}
        onRenderProcessGone={() => setFailed(true)}
      />
    </View>
  );
});

export default ParticleRaysBackground;

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
  },
  webView: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'transparent',
  },
});
