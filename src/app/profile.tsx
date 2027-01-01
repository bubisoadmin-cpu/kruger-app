// A person's own page: who they are, their photos, trips, animals seen and badges. Without an id it
// is yours.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { ExampleTag } from '@/components/example-tag';
import { OwnPhoto } from '@/components/photo';
import { Line, Page, Words } from '@/components/page';
import { Badges } from '@/components/rewards/badges';
import { Rank } from '@/components/rewards/rank';
import { Sheet } from '@/components/sheet';
import { askBlock, FollowButton, Name, PostPicture, ReportSheet } from '@/components/social/parts';
import { openPost } from '@/components/social/post-card';
import { Switcher } from '@/components/switcher';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMe } from '@/lib/accounts';
import { useFriends } from '@/lib/chats';
import { useSeen } from '@/lib/life-list';
import { badgesFor, NO_FACTS, tierOf, useRewards } from '@/lib/rewards';
import { followedBy, followersOf, isPrivate, stateOf, useBlocked, useFollows, usePerson, usePosts, type Shown } from '@/lib/social';
import { useTrips } from '@/lib/trips';

type Part = 'photos' | 'trips' | 'seen' | 'badges';

export default function ProfileScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const me = useMe();
  const person = usePerson(id ?? me?.id);
  if (!person && !id) return <Start />;
  if (!person)
    return (
      <Page title="Nobody here" home="/community">
        <Words>This profile isn’t on this phone any more.</Words>
      </Page>
    );
  return <Profile key={person.id} person={person} mine={person.id === me?.id} />;
}

function Start() {
  return (
    <Page title="Your profile" intro="Your photos, trips, animals and badges in one place. Nobody sees anything until you share it." right={<Cog />}>
      <View style={styles.start}>
        <SideBySide>
          <SignButton label="Create account" onPress={() => router.push('/account')} />
          <SignButton quiet label="Log in" onPress={() => router.push('/login')} />
        </SideBySide>
      </View>
    </Page>
  );
}

const Cog = () => <RoundButton icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} />;

function Profile({ person, mine }: { person: Shown; mine: boolean }) {
  const { width, gutter } = useLayout();
  const me = useMe();
  const follows = useFollows();
  const blocked = useBlocked().has(person.id);
  const all = usePosts().filter((post) => post.by === person.id);
  const [part, setPart] = useState<Part>('photos');
  const [menu, setMenu] = useState(false);
  const [wrong, setWrong] = useState(false);
  const canWrite = useFriends().some((one) => one.person.id === person.id);
  const closed = !mine && isPrivate(person) && stateOf(follows, me?.id, person.id) !== 'yes';
  const across = Math.min(width - gutter * 2, 640);
  const size = Math.floor((across - 6) / 3);
  const people = (show: string) => router.push({ pathname: '/people', params: { show, id: person.id } });

  return (
    <Page
      home="/community"
      right={
        <View style={styles.right}>
          {mine ? <Cog /> : <RoundButton icon="ellipsis-horizontal" label={`Block or report ${person.name}`} onPress={() => setMenu(true)} />}
        </View>
      }>
      <View style={styles.top}>
        <Avatar picture={person.picture} photo={person.photo} size={92} />
        <View style={styles.counts}>
          <Count number={all.length} label={all.length === 1 ? 'post' : 'posts'} onPress={() => setPart('photos')} />
          <Count number={followersOf(follows, person.id).length} label="followers" onPress={() => people('followers')} />
          <Count number={followedBy(follows, person.id).length} label="following" onPress={() => people('following')} />
        </View>
      </View>
      <View style={styles.who}>
        <Name person={person} size={24} coin={false} />
        {person.rank && !person.quiet ? <Rank rank={person.rank} /> : null}
        {person.sample ? <ExampleTag middle label="Sample" /> : null}
        {isPrivate(person) ? <Ionicons accessibilityLabel="Private profile" name="lock-closed" size={17} color={Colors.textSoft} /> : null}
      </View>
      {person.real && person.real !== person.name && !person.child ? <Text style={styles.real}>{person.real}</Text> : null}
      {person.bio ? <Text style={styles.bio}>{person.bio}</Text> : mine ? <Words>Say something short about yourself. Tap Edit.</Words> : null}
      <View style={styles.buttons}>
        {blocked ? null : (
          <SideBySide>
            {mine ? <SignButton quiet icon="pencil-outline" label="Edit" onPress={() => router.push({ pathname: '/account', params: { id: person.id } })} /> : <FollowButton person={person} />}
            {!mine && canWrite ? <SignButton icon="paper-plane-outline" label="Message" onPress={() => router.push({ pathname: '/chat', params: { id: person.id } })} /> : null}
            {mine ? <SignButton icon="add" label="Share a photo" onPress={() => router.push('/share')} /> : null}
          </SideBySide>
        )}
      </View>
      {blocked ? (
        <Words>You blocked {person.name}. You can undo this in Settings.</Words>
      ) : closed ? (
        <View style={styles.closed}>
          <Ionicons name="lock-closed-outline" size={30} color={Colors.textSoft} />
          <Text style={styles.closedTitle}>This profile is private</Text>
          <Words>Ask to follow {person.name}. If they say yes, you’ll see their photos here.</Words>
        </View>
      ) : (
        <>
          <Switcher
            options={[
              { id: 'photos', label: 'Photos' },
              { id: 'trips', label: 'Trips' },
              { id: 'seen', label: 'Seen' },
              { id: 'badges', label: 'Badges' },
            ]}
            on={part}
            onChange={(next) => setPart(next as Part)}
          />
          {part === 'photos' ? (
            <View style={styles.grid}>
              {all.map((post) => (
                <Pressable key={post.id} accessibilityRole="link" accessibilityLabel={`Open this photo${post.species ? ` of a ${getSpecies(post.species)?.name}` : ''}`} onPress={() => openPost(post.id)} style={({ pressed }) => pressed && { opacity: 0.7 }}>
                  <PostPicture photo={post.photo} style={{ width: size, height: size, borderRadius: 8, backgroundColor: Colors.panel }} />
                  {post.audience !== 'everyone' ? <Ionicons name={post.audience === 'me' ? 'lock-closed' : 'people'} size={15} color="#FFFFFF" style={styles.lock} /> : null}
                </Pressable>
              ))}
              {all.length ? null : <Words>{mine ? 'Nothing shared yet. Your trips and sightings stay private until you share a photo.' : 'No photos yet.'}</Words>}
            </View>
          ) : mine ? (
            <Mine part={part} who={person.id} size={size} />
          ) : (
            <Theirs part={part} person={person} size={size} />
          )}
        </>
      )}
      {menu ? (
        <Sheet title={person.name} onClose={() => setMenu(false)}>
          <SideBySide>
            <SignButton quiet icon="flag-outline" label="Report" onPress={() => (setMenu(false), setWrong(true))} />
            <SignButton quiet icon="ban-outline" label="Block" onPress={() => (setMenu(false), askBlock(person, me))} />
          </SideBySide>
        </Sheet>
      ) : null}
      {wrong ? <ReportSheet kind="person" what={person.id} who={person} onClose={() => setWrong(false)} /> : null}
    </Page>
  );
}

function Mine({ part, who, size }: { part: Part; who: string; size: number }) {
  const trips = useTrips();
  const seen = useSeen();
  const rewards = useRewards(who);
  if (part === 'trips')
    return (
      <View>
        <Words>Only you see your trips.</Words>
        {trips.map((trip) => (
          <TripLine key={trip.id} title={trip.title} text={`${trip.photos.length} ${trip.photos.length === 1 ? 'photo' : 'photos'}`} picture={trip.cover ?? trip.photos[0]?.name ? <OwnPhoto name={(trip.cover ?? trip.photos[0]?.name)!} style={styles.thumb} /> : <View style={styles.thumb} />} onPress={() => router.push({ pathname: '/trip', params: { id: trip.id } })} />
        ))}
      </View>
    );
  if (part === 'seen') return <SeenGrid ids={[...seen]} size={size} />;
  return (
    <View>
      <Badges list={rewards.badges.filter(tierOf)} />
      <Line icon="medal-outline" title="All badges" text={`${rewards.level.name}, ${rewards.points} points`} onPress={() => router.push('/rewards')} />
    </View>
  );
}

function Theirs({ part, person, size }: { part: Part; person: Shown; size: number }) {
  if (part === 'trips')
    return (
      <View>
        {person.trips?.map((trip) => <TripLine key={trip.title} title={trip.title} text={`${trip.days} days`} picture={<Image source={getSpecies(trip.photo)?.photo} style={styles.thumb} contentFit="cover" />} />)}
        {person.trips?.length ? null : <Words>No trips to see.</Words>}
      </View>
    );
  if (part === 'seen') return <SeenGrid ids={person.seen ?? []} size={size} />;
  const have = badgesFor(NO_FACTS).map((one) => ({ ...one, have: person.badges?.[one.id] ?? 0 })).filter(tierOf);
  return have.length ? <Badges list={have} theirs /> : <Words>No badges to see yet.</Words>;
}

const TripLine = ({ title, text, picture, onPress }: { title: string; text: string; picture: React.ReactNode; onPress?: () => void }) => (
  <Pressable accessibilityRole={onPress ? 'link' : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.trip, pressed && { opacity: 0.7 }]}>
    {picture}
    <View style={{ flex: 1 }}>
      <Text style={styles.tripTitle}>{title}</Text>
      <Words>{text}</Words>
    </View>
    {onPress ? <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} /> : null}
  </Pressable>
);

const SeenGrid = ({ ids, size }: { ids: string[]; size: number }) => (
  <View style={styles.grid}>
    {ids.map((one) => {
      const species = getSpecies(one);
      return species ? (
        <Pressable key={one} accessibilityRole="link" accessibilityLabel={species.name} onPress={() => router.push({ pathname: '/species', params: { id: one } })} style={{ width: size }}>
          <Image source={species.photo} style={{ width: size, height: size * 0.8, borderRadius: 8 }} contentFit="cover" />
          <Text numberOfLines={1} style={styles.animal}>
            {species.name}
          </Text>
        </Pressable>
      ) : null;
    })}
    {ids.length ? null : <Words>Nothing seen yet.</Words>}
  </View>
);

const Count = ({ number, label, onPress }: { number: number; label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={`${number} ${label}`} onPress={onPress} style={({ pressed }) => [styles.count, pressed && { opacity: 0.6 }]}>
    <Text style={styles.number}>{number}</Text>
    <Text style={styles.countLabel}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  start: { marginTop: 24 },
  right: { flexDirection: 'row', gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  counts: { flex: 1, flexDirection: 'row', gap: 8 },
  count: { flexGrow: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  number: { fontFamily: Fonts.bold, fontSize: 22, lineHeight: 27, color: Colors.text },
  countLabel: { fontFamily: Fonts.body, fontSize: 14.5, lineHeight: 19, color: Colors.textSoft },
  who: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 10, rowGap: 4, marginTop: 14 },
  real: { marginTop: 2, fontFamily: Fonts.medium, fontSize: 17, lineHeight: 24, color: Colors.text },
  bio: { marginTop: 2, fontFamily: Fonts.body, fontSize: 17, lineHeight: 24, color: Colors.text },
  buttons: { marginTop: 16, marginBottom: 14 },
  closed: { alignItems: 'center', gap: 6, paddingVertical: 36, paddingHorizontal: 20 },
  closedTitle: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 26, color: Colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  lock: { position: 'absolute', right: 7, top: 7 },
  animal: { marginTop: 4, marginBottom: 10, fontFamily: Fonts.medium, fontSize: 13.5, lineHeight: 17, color: Colors.text },
  trip: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  tripTitle: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  thumb: { width: 84, height: 62, borderRadius: 10, backgroundColor: Colors.panel },
});
