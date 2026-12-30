import BackLink from '@/components/BackLink';
import Screen, { ScreenTitle } from '@/components/Screen';
import { KANJI_CANVAS_LICENSE } from '@/constants/licenses';
import Constants from 'expo-constants';
import { ReactNode } from 'react';
import { Linking, Text, View } from 'react-native';

export default function CreditsScreen() {
  return (
    <Screen>
      <BackLink />
      <View className="gap-1">
        <ScreenTitle>Crédits</ScreenTitle>
        <Text className="text-base text-base-content/60">
          KanjiMori {Constants.expoConfig?.version}
        </Text>
      </View>

      <Credit title="Reconnaissance des kanjis" url="https://github.com/asdfjkl/kanjicanvas">
        Kanji Canvas, de Dominik Klein. Adapté en TypeScript pour cette appli.
      </Credit>

      <Credit title="Police japonaise" url="https://openfontlicense.org">
        Noto Sans JP, © Adobe, sous licence SIL Open Font License 1.1.
      </Credit>

      <Credit title="Icônes" url="https://ionic.io/ionicons">
        Ionicons, sous licence MIT.
      </Credit>

      <View className="gap-2">
        <Text className="text-sm font-semibold uppercase tracking-widest text-base-content/60">
          Licence de Kanji Canvas
        </Text>
        <Text className="text-xs text-base-content/60">{KANJI_CANVAS_LICENSE}</Text>
      </View>
    </Screen>
  );
}

function Credit({ title, url, children }: { title: string; url: string; children: ReactNode }) {
  return (
    <View className="gap-1 rounded-2xl bg-primary-container p-4">
      <Text className="text-base font-bold text-primary-container-content">{title}</Text>
      <Text className="text-base text-primary-container-content/80">{children}</Text>
      <Text
        className="text-base text-secondary underline"
        onPress={() => Linking.openURL(url)}
        accessibilityRole="link"
      >
        {url.replace('https://', '')}
      </Text>
    </View>
  );
}
