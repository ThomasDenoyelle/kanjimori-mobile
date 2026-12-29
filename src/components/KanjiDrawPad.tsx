import { Pattern, Point, Stroke } from '@/lib/kanji-recognition';
import { useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

// Encre presque noire sur fond blanc : comme sur le site, et lisible en plein soleil
const INK_COLOR = '#1d232a';
const INK_WIDTH = 6;

type KanjiDrawPadProps = {
  /** Côté de la zone de dessin, en px. */
  size: number;
  /** Traits déjà terminés (l'état vit dans le parent). */
  strokes: Pattern;
  /** Appelée quand le doigt se lève : le trait est terminé. */
  onStrokeEnd: (stroke: Stroke) => void;
};

/** Transforme une liste de points en chemin SVG : « M x y L x y L x y… ». */
function toPath(stroke: Stroke): string {
  return stroke
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
}

export default function KanjiDrawPad({ size, strokes, onStrokeEnd }: KanjiDrawPadProps) {
  // Trait en cours de dessin (doigt posé)
  const [currentStroke, setCurrentStroke] = useState<Stroke>([]);

  // Le PanResponder est créé une seule fois : il lit les valeurs à jour via des refs,
  // sinon il garderait celles du premier rendu (« closure » figée).
  const currentRef = useRef<Stroke>([]);
  const onStrokeEndRef = useRef(onStrokeEnd);
  onStrokeEndRef.current = onStrokeEnd;

  const clamp = (value: number) => Math.min(Math.max(value, 0), size);

  function addPoint(x: number, y: number) {
    const point: Point = [clamp(x), clamp(y)];
    currentRef.current = [...currentRef.current, point];
    setCurrentStroke(currentRef.current);
  }

  function endStroke() {
    if (currentRef.current.length > 0) {
      onStrokeEndRef.current(currentRef.current);
    }
    currentRef.current = [];
    setCurrentStroke([]);
  }

  const panResponder = useRef(
    PanResponder.create({
      // On capte tous les touchers de la zone, et on ne les cède à personne
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => {
        currentRef.current = [];
        addPoint(event.nativeEvent.locationX, event.nativeEvent.locationY);
      },
      onPanResponderMove: (event) => {
        addPoint(event.nativeEvent.locationX, event.nativeEvent.locationY);
      },
      onPanResponderRelease: endStroke,
      onPanResponderTerminate: endStroke,
    }),
  ).current;

  return (
    <View
      className="overflow-hidden rounded-2xl bg-white"
      style={{ width: size, height: size }}
      {...panResponder.panHandlers}
    >
      {/* pointerEvents="none" : le doigt touche toujours la View, jamais un trait SVG,
          sinon locationX/Y seraient mesurés par rapport au trait touché */}
      <Svg width={size} height={size} pointerEvents="none">
        {[...strokes, currentStroke].map((stroke, index) =>
          stroke.length > 0 ? (
            <Path
              key={index}
              d={toPath(stroke)}
              stroke={INK_COLOR}
              strokeWidth={INK_WIDTH}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ) : null,
        )}
      </Svg>
    </View>
  );
}
