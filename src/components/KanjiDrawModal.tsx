import { Pattern, recognizeKanji, Stroke } from '@/lib/kanji-recognition';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import KanjiDrawPad from './KanjiDrawPad';

const PAD_SIZE = 280;
const MAX_CANDIDATES = 5;

// Couleurs des icônes (composants tiers : pas de className)
const ICON_COLOR = '#ffffff';
const ERROR_COLOR = '#ff5252';

type KanjiDrawModalProps = {
  visible: boolean;
  /** Valeur actuelle du champ kanji, affichée et complétée par le dessin. */
  value: string;
  onChangeValue: (text: string) => void;
  onClose: () => void;
};

export default function KanjiDrawModal({ visible, value, onChangeValue, onClose }: KanjiDrawModalProps) {
  const [strokes, setStrokes] = useState<Pattern>([]);
  // null = pas encore analysé ; [] = analysé, rien trouvé
  const [candidates, setCandidates] = useState<string[] | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  function addStroke(stroke: Stroke) {
    setStrokes((prev) => [...prev, stroke]);
    // Le dessin a changé : les anciens candidats ne sont plus valables
    setCandidates(null);
  }

  function undoStroke() {
    setStrokes((prev) => prev.slice(0, -1));
    setCandidates(null);
  }

  function clearPad() {
    setStrokes([]);
    setCandidates(null);
  }

  function analyze() {
    setIsAnalyzing(true);
    // La reconnaissance bloque le fil JavaScript quelques centaines de ms :
    // on laisse d'abord React afficher l'indicateur de chargement.
    setTimeout(() => {
      setCandidates(recognizeKanji(strokes, MAX_CANDIDATES));
      setIsAnalyzing(false);
    }, 50);
  }

  function pickCandidate(char: string) {
    Haptics.selectionAsync();
    onChangeValue(value + char);
    // On efface pour pouvoir dessiner le caractère suivant
    clearPad();
  }

  function deleteLastChar() {
    // Array.from découpe par caractère, et pas par unité de code UTF-16
    onChangeValue(Array.from(value).slice(0, -1).join(''));
  }

  function close() {
    clearPad();
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      {/* Fond assombri */}
      <View className="flex-1 items-center justify-center bg-black/60 px-4">
        <View className="w-full max-w-sm items-center gap-4 rounded-3xl bg-base-100 p-6">
          <Text className="text-xl font-bold text-base-content">Dessine le kanji</Text>

          {/* Aperçu de la réponse en cours */}
          <View className="w-full flex-row items-center justify-between rounded-xl bg-base-300 px-4 py-3">
            <Text className="flex-1 font-jp text-3xl leading-[44px] text-base-content">{value}</Text>
            <Pressable onPress={deleteLastChar} hitSlop={12} disabled={value.length === 0}>
              <Ionicons
                name="backspace"
                size={26}
                color={ERROR_COLOR}
                style={{ opacity: value.length === 0 ? 0.3 : 1 }}
              />
            </Pressable>
          </View>

          <KanjiDrawPad size={PAD_SIZE} strokes={strokes} onStrokeEnd={addStroke} />

          {/* Candidats : on choisit le bon parmi les plus probables */}
          <View className="h-14 w-full flex-row items-center justify-center gap-2">
            {isAnalyzing ? (
              <ActivityIndicator color={ICON_COLOR} />
            ) : candidates === null ? (
              <Text className="text-sm text-base-content/50">
                {strokes.length === 0 ? 'Dessine dans le cadre blanc' : 'Appuie sur Analyser'}
              </Text>
            ) : candidates.length === 0 ? (
              <Text className="text-sm text-warning">Aucun kanji reconnu…</Text>
            ) : (
              candidates.map((char) => (
                <Pressable
                  key={char}
                  className="h-12 w-12 items-center justify-center rounded-xl border-2 border-primary bg-primary-container"
                  onPress={() => pickCandidate(char)}
                >
                  <Text className="font-jp text-2xl leading-[36px] text-primary-container-content">{char}</Text>
                </Pressable>
              ))
            )}
          </View>

          {/* Actions sur le dessin */}
          <View className="w-full flex-row gap-2">
            <ActionButton icon="arrow-undo" label="Retour" onPress={undoStroke} disabled={strokes.length === 0} />
            <ActionButton icon="trash" label="Effacer" onPress={clearPad} disabled={strokes.length === 0} danger />
            <Pressable
              className={`flex-1 flex-row items-center justify-center gap-1 rounded-xl py-3 ${
                strokes.length === 0 || isAnalyzing ? 'bg-success/40' : 'bg-success'
              }`}
              onPress={analyze}
              disabled={strokes.length === 0 || isAnalyzing}
            >
              <Ionicons name="search" size={18} color={ICON_COLOR} />
              <Text className="font-bold text-success-content">Analyser</Text>
            </Pressable>
          </View>

          <Pressable className="self-end py-1" onPress={close} hitSlop={8}>
            <Text className="text-base font-bold text-base-content">Terminer</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

type ActionButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  disabled: boolean;
  danger?: boolean;
};

function ActionButton({ icon, label, onPress, disabled, danger = false }: ActionButtonProps) {
  return (
    <Pressable
      className={`flex-1 flex-row items-center justify-center gap-1 rounded-xl border-2 py-3 ${
        danger ? 'border-error' : 'border-base-content/40'
      }`}
      style={{ opacity: disabled ? 0.4 : 1 }}
      onPress={onPress}
      disabled={disabled}
    >
      <Ionicons name={icon} size={18} color={danger ? ERROR_COLOR : ICON_COLOR} />
      <Text className={`font-bold ${danger ? 'text-error' : 'text-base-content'}`}>{label}</Text>
    </Pressable>
  );
}
