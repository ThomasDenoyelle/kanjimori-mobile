import { NativeTabs } from 'expo-router/native-tabs';

// La barre est un composant natif : elle ne lit pas className, d'où les couleurs en dur
// (mêmes valeurs que global.css). Sur iOS 26, le fond « verre » est géré par le système.
const COLORS = {
  background: '#1d232a', // base-100
  indicator: '#2b2344', // primary-container
  inactive: '#9ca3af',
  active: '#a78bfa', // secondary
};

export default function TabsLayout() {
  return (
    <NativeTabs
      backgroundColor={COLORS.background}
      indicatorColor={COLORS.indicator}
      tintColor={COLORS.active}
      iconColor={{ default: COLORS.inactive, selected: COLORS.active }}
      labelStyle={{ default: { color: COLORS.inactive }, selected: { color: COLORS.active } }}
    >
      {/* sf = symbole d'Apple (iOS), md = symbole Material (Android) */}
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        <NativeTabs.Trigger.Label>Accueil</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="library">
        <NativeTabs.Trigger.Icon sf={{ default: 'books.vertical', selected: 'books.vertical.fill' }} md="library_books" />
        <NativeTabs.Trigger.Label>Bibliothèque</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="sheets">
        <NativeTabs.Trigger.Icon sf={{ default: 'text.book.closed', selected: 'text.book.closed.fill' }} md="menu_book" />
        <NativeTabs.Trigger.Label>Fiches</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="community">
        <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} md="groups" />
        <NativeTabs.Trigger.Label>Communauté</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="account">
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="account_circle" />
        <NativeTabs.Trigger.Label>Compte</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
