import ListRow from '@/components/ListRow';
import Screen, { ScreenTitle } from '@/components/Screen';
import { useAuth } from '@/contexts/auth-context';
import { useApiData } from '@/hooks/use-api-data';
import { Me } from '@/lib/api/auth';
import { AVATARS_URL } from '@/lib/api/config';
import { router } from 'expo-router';
import { Alert, Image, Pressable, Text, View } from 'react-native';

export default function AccountScreen() {
  // Le profil déjà connu s'affiche tout de suite, puis refreshUser le met à jour
  const { user: me, signOut, refreshUser } = useAuth();
  const { error, isRefreshing, refresh } = useApiData(refreshUser);

  function confirmSignOut() {
    Alert.alert('Se déconnecter ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: signOut },
    ]);
  }

  return (
    <Screen isLoading={!me} error={error} isRefreshing={isRefreshing} onRefresh={refresh}>
      <ScreenTitle>Compte</ScreenTitle>

      {me && (
        <>
          <View className="items-center gap-3">
            <Avatar me={me} />
            <Text className="text-2xl font-bold text-base-content">
              {[me.firstname, me.lastname].filter(Boolean).join(' ')}
            </Text>
          </View>

          <View className="rounded-2xl bg-primary-container px-5">
            <InfoRow label="Prénom" value={me.firstname} />
            <InfoRow label="Nom" value={me.lastname} />
            <InfoRow label="Email" value={me.email} />
            <InfoRow
              label="Membre depuis"
              value={new Date(me.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
              isLast
            />
          </View>
        </>
      )}

      <View className="gap-3">
        <ListRow
          icon="create-outline"
          title="Modifier mon compte"
          subtitle="Nom, email, mot de passe"
          onPress={() => router.push('/edit-account')}
        />
        <ListRow icon="information-circle-outline" title="Crédits" onPress={() => router.push('/credits')} />
      </View>

      <Pressable className="items-center rounded-xl border-2 border-error py-3" onPress={confirmSignOut}>
        <Text className="text-lg font-bold text-error">Se déconnecter</Text>
      </Pressable>

      <Pressable className="items-center py-2" onPress={() => router.push('/delete-account')} hitSlop={8}>
        <Text className="text-base text-base-content/60 underline">Supprimer mon compte</Text>
      </Pressable>
    </Screen>
  );
}

function Avatar({ me }: { me: Me }) {
  if (me.avatar) {
    return <Image className="h-24 w-24 rounded-full" source={{ uri: `${AVATARS_URL}/${me.avatar}` }} />;
  }
  const initials = `${me.firstname?.[0] ?? ''}${me.lastname?.[0] ?? ''}`.toUpperCase();
  return (
    <View className="h-24 w-24 items-center justify-center rounded-full bg-primary">
      <Text className="text-3xl font-bold text-primary-content">{initials}</Text>
    </View>
  );
}

function InfoRow({ label, value, isLast = false }: { label: string; value?: string | null; isLast?: boolean }) {
  return (
    <View
      className={`flex-row items-center justify-between gap-4 py-4 ${
        isLast ? '' : 'border-b border-primary-container-content/10'
      }`}
    >
      <Text className="text-base text-primary-container-content/60">{label}</Text>
      <Text className="flex-1 text-right text-base text-primary-container-content" numberOfLines={1}>
        {value || '—'}
      </Text>
    </View>
  );
}
