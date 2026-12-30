import { analyzeText, MAX_TEXT_LENGTH } from '@/lib/api/text-analysis';
import { Kanji } from '@/types/kanji';
import { useState } from 'react';
import { ActivityIndicator, Keyboard, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TextImportModalProps = {
  visible: boolean;
  /** Reçoit les mots trouvés (au moins un). */
  onWords: (words: Kanji[]) => void;
  onClose: () => void;
};

/** Fenêtre où coller un texte japonais, pour en extraire le vocabulaire. */
export default function TextImportModal({ visible, onWords, onClose }: TextImportModalProps) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const canAnalyze = text.trim() !== '' && !isAnalyzing;

  async function analyze() {
    Keyboard.dismiss();
    setError(null);
    setIsAnalyzing(true);
    try {
      const words = await analyzeText(text.trim());
      if (words.length === 0) {
        setError('Aucun mot trouvé. Vérifie que le texte est bien en japonais.');
      } else {
        setText('');
        onWords(words);
      }
    } catch (e) {
      // Le texte reste dans le champ : pas besoin de le recoller pour réessayer
      setError(e instanceof Error ? e.message : 'Analyse impossible.');
    } finally {
      setIsAnalyzing(false);
    }
  }

  function close() {
    // Pendant l'analyse, les mots arriveraient dans un formulaire qu'on a repris en main
    if (isAnalyzing) return;
    setError(null);
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <ScrollView
        className="flex-1 bg-base-200"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap: 24,
          paddingHorizontal: 24,
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 32,
        }}
      >
        <Pressable className="self-start py-2" onPress={close} disabled={isAnalyzing} hitSlop={8}>
          <Text className="text-base font-semibold text-secondary">Annuler</Text>
        </Pressable>

        <View className="gap-2">
          <Text className="text-3xl font-bold text-base-content">Depuis un texte</Text>
          <Text className="text-base text-base-content/60">
            Colle un texte japonais : ses mots seront ajoutés avec leur lecture et leur traduction.
          </Text>
        </View>

        <View className="gap-2">
          <TextInput
            className="h-56 rounded-xl border-2 border-base-content/20 bg-base-100 px-4 py-3 font-jp text-lg text-base-content"
            value={text}
            onChangeText={setText}
            editable={!isAnalyzing}
            placeholder="私は毎日日本語を勉強します。"
            placeholderTextColor="#ffffff66"
            accessibilityLabel="Texte japonais"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={MAX_TEXT_LENGTH}
            multiline
            textAlignVertical="top"
          />
          <Text className="text-right text-xs text-base-content/60">
            {text.length} / {MAX_TEXT_LENGTH}
          </Text>
        </View>

        {error && <Text className="text-center text-error">{error}</Text>}

        <Pressable
          className={`items-center rounded-xl py-4 ${canAnalyze ? 'bg-primary' : 'bg-primary/40'}`}
          onPress={analyze}
          disabled={!canAnalyze}
        >
          {isAnalyzing ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-lg font-bold text-primary-content">Extraire les mots</Text>
          )}
        </Pressable>
      </ScrollView>
    </Modal>
  );
}
