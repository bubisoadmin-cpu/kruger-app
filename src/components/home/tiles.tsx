// The glass tiles on the home screen. Each one shows something of yours when there is something to
// show: your last sighting, the drive you planned, the jigsaw you were busy with.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Image as SvgImage, Path, Rect } from 'react-native-svg';

import { Glass } from '@/components/glass';
import { MiniMap } from '@/components/home/mini-map';
import { OwnPhoto } from '@/components/photo';
import { Photos } from '@/constants/photos';
import { BIRDS, getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { boardFor, parkDay } from '@/lib/bingo';
import { crafts } from '@/lib/crafts';
import { currentDrive } from '@/lib/drive';
import type { Point } from '@/lib/geo';
import { cut } from '@/lib/jigsaw';
import { useSeen } from '@/lib/life-list';
import { ago, sightings } from '@/lib/sightings';
import { useTrips } from '@/lib/trips';
import { useFar } from '@/lib/units';

export function Tiles() {
  const { wide } = useLayout();
  const far = useFar();
  const seen = sightings.use();
  const drive = currentDrive.use();
  const [trip] = useTrips();
  const started = crafts.use().find((craft) => !craft.total || craft.done.length < craft.total);
  const birds = useSeen();

  const last = seen[0];
  const lastSpecies = getSpecies(last?.species);
  const ticked = BIRDS.filter((bird) => birds.has(bird.id)).length;
  const day = parkDay();
  const found = new Set(seen.filter((item) => parkDay(item.at) === day).map((item) => item.species));
  const board = boardFor(day);
  const cover = trip?.cover ?? trip?.photos[0]?.name;

  return (
    <View style={styles.tiles}>
      <Tile href="/map" title="Kruger map" text="Every road, camp and waterhole. No signal needed." double wide={wide}>
        <MiniMap seen={seen} />
        <LinearGradient colors={['rgba(14,14,18,0)', 'rgba(14,14,18,0.78)']} locations={[0.25, 0.85]} style={StyleSheet.absoluteFill} />
      </Tile>

      <Tile
        href="/sightings"
        title="Sightings"
        text={last && lastSpecies ? `${lastSpecies.name}, ${ago(last.at).replace(/^J/, 'j')}` : 'Remember what you see'}
        wide={wide}>
        {last?.photo ? (
          <OwnPhoto name={last.photo} style={StyleSheet.absoluteFill} />
        ) : (
          <Image source={lastSpecies?.photo ?? Photos.lion.source} style={StyleSheet.absoluteFill} contentFit="cover" />
        )}
        <Shade />
      </Tile>

      <Tile
        href={drive ? '/map' : '/plan'}
        title={drive ? 'Your drive' : 'Plan a drive'}
        text={drive ? `${drive.to ? `To ${drive.to}` : `From ${drive.from} and back`}, ${far(drive.km)}` : 'Be back before the gates close'}
        wide={wide}>
        <RouteArt points={drive?.points} />
      </Tile>

      <Tile
        href="/bingo"
        title="Safari bingo"
        text={found.size ? `${board.filter((id) => found.has(id)).length} of 36 today` : 'Who in the car wins today?'}
        wide={wide}>
        <BingoArt board={board} found={found} />
      </Tile>

      <Tile href="/birds" title="Bird book" text={`${ticked} of ${BIRDS.length} seen`} wide={wide}>
        <Image source={Photos.roller.source} style={StyleSheet.absoluteFill} contentFit="cover" />
        <Shade />
      </Tile>

      <Tile
        href="/memories"
        title="Trips"
        text={trip ? `${trip.title}${trip.photos.length ? `, ${trip.photos.length} ${trip.photos.length === 1 ? 'photo' : 'photos'}` : ''}` : 'Your photos, sorted into days'}
        wide={wide}>
        {cover ? <OwnPhoto name={cover} style={StyleSheet.absoluteFill} /> : <Image source={Photos.elephants.source} style={StyleSheet.absoluteFill} contentFit="cover" />}
        <Shade />
      </Tile>

      <Tile
        href={started ? { pathname: started.kind === 'jigsaw' ? '/jigsaw' : '/paint', params: { id: started.id } } : '/create'}
        title={started ? 'Carry on' : 'Create'}
        text={
          started
            ? `${started.kind === 'jigsaw' ? `${started.size}-piece jigsaw` : 'Your painting'}, ${Math.floor((started.done.length / (started.total || Infinity)) * 100)}% done`
            : 'Jigsaws and paint by number'
        }
        wide={wide}>
        <JigsawArt />
      </Tile>
    </View>
  );
}

type TileProps = { href: Href; title: string; text: string; double?: boolean; wide: boolean; children: ReactNode };

function Tile({ href, title, text, double, wide, children }: TileProps) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}. ${text}`}
      onPress={() => router.push(href)}
      style={({ pressed }) => [wide ? styles.tileWide : styles.tile, double && (wide ? styles.doubleWide : styles.double), pressed && styles.pressed]}>
      <Glass radius={24} style={[styles.glass, wide && styles.glassWide]}>
        <View style={styles.art}>{children}</View>
        <Text style={styles.title}>{title}</Text>
        <Text numberOfLines={2} style={styles.text}>
          {text}
        </Text>
      </Glass>
    </Pressable>
  );
}

const Shade = () => (
  <LinearGradient colors={['rgba(14,12,16,0.05)', 'rgba(14,12,16,0.2)', 'rgba(14,12,16,0.88)']} locations={[0, 0.4, 0.86]} style={StyleSheet.absoluteFill} />
);

// The shape of the drive you planned, or a friendly squiggle when there isn't one.
function RouteArt({ points }: { points?: Point[] }) {
  const { path, ends } = useMemo(() => {
    if (!points?.length)
      return { path: 'M22 82C44 50 66 86 88 56S122 18 150 26', ends: [[22, 82], [150, 26]] };
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const scale = Math.min(136 / (right - left || 1), 78 / (bottom - top || 1));
    const place = (point: Point) => [
      85 + (point.x - (left + right) / 2) * scale,
      54 + (point.y - (top + bottom) / 2) * scale,
    ];
    const step = Math.max(1, Math.floor(points.length / 160));
    const line = points.filter((_, index) => index % step === 0 || index === points.length - 1).map(place);
    return { path: `M${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`, ends: [line[0], line[line.length - 1]] };
  }, [points]);
  return (
    <Svg width="100%" height="62%" viewBox="0 0 170 108">
      <Path d={path} stroke="rgba(12,10,14,0.55)" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={path} stroke={Colors.sign} strokeWidth={4.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {ends.map(([x, y], index) => (
        <Circle key={index} cx={x} cy={y} r={6.5} fill="#FFFFFF" stroke={Colors.ink} strokeWidth={2} />
      ))}
    </Svg>
  );
}

// Today's board, in small.
function BingoArt({ board, found }: { board: string[]; found: Set<string> }) {
  return (
    <View style={styles.bingo}>
      {board.slice(0, 18).map((id) => (
        <Image key={id} source={getSpecies(id)?.photo} contentFit="cover" style={[styles.square, found.has(id) && styles.won]} />
      ))}
      <LinearGradient colors={['rgba(14,12,16,0)', 'rgba(14,12,16,0.86)']} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const PIECES = cut(300, 200, 6).pieces;
function JigsawArt() {
  return (
    <Svg width="100%" height="66%" viewBox="0 0 170 112">
      <Defs>
        <ClipPath id="home-a">
          <Path d={PIECES[0].path} />
        </ClipPath>
        <ClipPath id="home-b">
          <Path d={PIECES[1].path} />
        </ClipPath>
      </Defs>
      {['home-a', 'home-b'].map((id, index) => (
        <G key={id} transform={index ? 'translate(6 14) rotate(9 110 40) scale(0.72)' : 'translate(8 18) scale(0.72)'}>
          <G clipPath={`url(#${id})`}>
            <Rect width={300} height={200} fill="#CFC6B8" />
            <SvgImage href={Photos.leopard.source} width={300} height={200} preserveAspectRatio="xMidYMid slice" />
          </G>
          <Path d={PIECES[index].path} fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth={2.4} />
        </G>
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  // Two to a row: a bit less than half, then stretched to fill it.
  tile: { flexGrow: 1, flexBasis: '46%' },
  double: { flexBasis: '100%' },
  tileWide: { flexGrow: 1, flexBasis: '22%' },
  doubleWide: { flexBasis: '46%' },
  glass: { height: 172, justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: 12 },
  glassWide: { height: 220, paddingHorizontal: 20, paddingBottom: 16 },
  art: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 24, overflow: 'hidden' },
  title: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 26, letterSpacing: -0.4, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: 'rgba(255,255,255,0.88)' },
  pressed: { transform: [{ scale: 0.975 }] },
  bingo: { flexDirection: 'row', flexWrap: 'wrap', padding: 10, gap: 3 },
  square: { width: '15%', flexGrow: 1, aspectRatio: 1, borderRadius: 5 },
  won: { borderWidth: 2, borderColor: Colors.sign },
});
