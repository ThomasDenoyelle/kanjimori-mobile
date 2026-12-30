import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SIZE = 56;
const MARGIN = 16;
// Distance entre le bouton principal et les autres, disposés en quart de cercle
const RADIUS = 88;
// Avec trois boutons, il faut plus de place entre eux
const WIDE_RADIUS = 120;
const IOS_TAB_BAR_HEIGHT = 49;

type CreateFabProps = {
  /** Dossier dans lequel créer. Sans lui, la création se fait à la racine. */
  folderId?: number;
  /** À mettre dans les écrans du dock, pour passer au-dessus de la barre. */
  aboveTabBar?: boolean;
};

/**
 * Bouton flottant « créer », inspiré du FAB de DaisyUI : il s'ouvre en quart de cercle.
 * À placer après l'écran, dans une View en flex-1 qui les contient tous les deux.
 */
export default function CreateFab({ folderId, aboveTabBar = false }: CreateFabProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  // 0 = fermé, 1 = ouvert : toutes les animations suivent cette seule valeur
  const progress = useSharedValue(0);

  // Android ajoute lui-même la hauteur de la barre d'onglets, iOS non
  const tabBarOffset = Platform.OS === 'ios' ? insets.bottom + IOS_TAB_BAR_HEIGHT : 0;
  // Un dossier ne contient que des quiz et des sous-dossiers : pas de fiche à y créer
  const hasSheet = folderId === undefined;
  const radius = hasSheet ? WIDE_RADIUS : RADIUS;
  const bottom = MARGIN + (aboveTabBar ? tabBarOffset : insets.bottom);

  function toggle(open: boolean) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsOpen(open);
    progress.value = withTiming(open ? 1 : 0, {
      duration: reduceMotion ? 0 : 200,
      easing: Easing.out(Easing.cubic),
    });
  }

  function openForm(pathname: '/quiz/new' | '/folder/new' | '/sheet/new') {
    toggle(false);
    router.push({ pathname, params: folderId ? { folder: folderId } : {} });
  }

  // Bouton retour d'Android : referme le menu avant de quitter l'écran
  useEffect(() => {
    if (!isOpen) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      toggle(false);
      return true;
    });
    return () => subscription.remove();
  });

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  // Le « + » pivote de 45° et devient une croix
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${progress.value * 45}deg` }] }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Fond assombri : le toucher referme le menu */}
      <Animated.View
        style={[StyleSheet.absoluteFill, backdropStyle]}
        pointerEvents={isOpen ? 'auto' : 'none'}
        aria-hidden={!isOpen}
      >
        <Pressable className="flex-1 bg-black/60" onPress={() => toggle(false)} accessibilityLabel="Fermer le menu" />
      </Animated.View>

      <View
        style={{ position: 'absolute', right: MARGIN, bottom, width: SIZE, height: SIZE }}
        pointerEvents="box-none"
      >
        <FabAction
          label="Quiz"
          icon="albums"
          angle={90}
          radius={radius}
          progress={progress}
          isOpen={isOpen}
          onPress={() => openForm('/quiz/new')}
        />
        {hasSheet && (
          <FabAction
            label="Fiche"
            isFeminine
            icon="book"
            angle={135}
            radius={radius}
            progress={progress}
            isOpen={isOpen}
            onPress={() => openForm('/sheet/new')}
          />
        )}
        <FabAction
          label={folderId ? 'Sous-dossier' : 'Dossier'}
          icon="folder"
          angle={180}
          radius={radius}
          progress={progress}
          isOpen={isOpen}
          onPress={() => openForm('/folder/new')}
        />

        <Pressable
          className="h-14 w-14 items-center justify-center rounded-full bg-primary shadow-lg"
          onPress={() => toggle(!isOpen)}
          accessibilityRole="button"
          accessibilityLabel={isOpen ? 'Fermer le menu' : 'Créer'}
          accessibilityState={{ expanded: isOpen }}
        >
          <Animated.View style={iconStyle}>
            <Ionicons name="add" size={32} color="#ffffff" />
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}

type FabActionProps = {
  label: string;
  /** Pour l'accord lu par les lecteurs d'écran : « Nouvelle fiche ». */
  isFeminine?: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  /** Direction de sortie, en degrés : 90 = vers le haut, 180 = vers la gauche. */
  angle: number;
  /** Distance au bouton principal. */
  radius: number;
  progress: SharedValue<number>;
  isOpen: boolean;
  onPress: () => void;
};

function FabAction({ label, isFeminine = false, icon, angle, radius, progress, isOpen, onPress }: FabActionProps) {
  const radians = (angle * Math.PI) / 180;
  const x = Math.cos(radians) * radius;
  // À l'écran, l'axe vertical est orienté vers le bas
  const y = -Math.sin(radians) * radius;

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateX: x * progress.value },
      { translateY: y * progress.value },
      { scale: 0.5 + progress.value / 2 },
    ],
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents={isOpen ? 'auto' : 'none'}
      aria-hidden={!isOpen}
    >
      <Pressable
        className="h-14 w-14 items-center justify-center rounded-full border-2 border-primary bg-primary-container shadow-lg"
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${isFeminine ? 'Nouvelle' : 'Nouveau'} ${label.toLowerCase()}`}
      >
        <Ionicons name={icon} size={24} color="#ffffff" />
      </Pressable>
      {/* Texte au-dessus du bouton, plus large que lui et centré */}
      <View style={{ position: 'absolute', left: -40, right: -40, bottom: SIZE + 4 }} pointerEvents="none">
        <Text className="text-center text-sm font-bold text-base-content">{label}</Text>
      </View>
    </Animated.View>
  );
}
