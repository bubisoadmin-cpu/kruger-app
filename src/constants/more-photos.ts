// The second and third photo of each animal, for the Field Guide. Who took them is shown in Credits.
// This file is only loaded once somebody opens an animal (see hooks/use-species-photos.ts).
export type MorePhotos = Record<string, { photo: number; by: string; photoId: number }[]>;

export const MORE_PHOTOS: MorePhotos = {
  'bateleur': [
    { photo: require('@/assets/species-more/bateleur-2.webp'), by: "Tom Heijnen", photoId: 410738526 },
    { photo: require('@/assets/species-more/bateleur-3.webp'), by: "Rosario Douglas", photoId: 486883291 },
  ],
  'african-fish-eagle': [
    { photo: require('@/assets/species-more/african-fish-eagle-2.webp'), by: "Rosario Douglas", photoId: 341724030 },
    { photo: require('@/assets/species-more/african-fish-eagle-3.webp'), by: "Martyn Drabik-Hamshare", photoId: 320640866 },
  ],
  'tawny-eagle': [
    { photo: require('@/assets/species-more/tawny-eagle-2.webp'), by: "Nick Block", photoId: 252116016 },
    { photo: require('@/assets/species-more/tawny-eagle-3.webp'), by: "nmoorhatch", photoId: 259831480 },
  ],
  'martial-eagle': [
    { photo: require('@/assets/species-more/martial-eagle-2.webp'), by: "Mike Musgrave", photoId: 459878995 },
    { photo: require('@/assets/species-more/martial-eagle-3.webp'), by: "Alan Manson", photoId: 239689105 },
  ],
  'wahlbergs-eagle': [
    { photo: require('@/assets/species-more/wahlbergs-eagle-2.webp'), by: "Valentin Moser", photoId: 335742698 },
    { photo: require('@/assets/species-more/wahlbergs-eagle-3.webp'), by: "nmoorhatch", photoId: 88876638 },
  ],
  'african-hawk-eagle': [
    { photo: require('@/assets/species-more/african-hawk-eagle-2.webp'), by: "linkie", photoId: 380999221 },
    { photo: require('@/assets/species-more/african-hawk-eagle-3.webp'), by: "Diego Carús", photoId: 27255561 },
  ],
  'brown-snake-eagle': [
    { photo: require('@/assets/species-more/brown-snake-eagle-2.webp'), by: "Sevin Dee", photoId: 460106051 },
    { photo: require('@/assets/species-more/brown-snake-eagle-3.webp'), by: "Alan Manson", photoId: 331181877 },
  ],
  'black-chested-snake-eagle': [
    { photo: require('@/assets/species-more/black-chested-snake-eagle-2.webp'), by: "Justin Ponder", photoId: 175621823 },
    { photo: require('@/assets/species-more/black-chested-snake-eagle-3.webp'), by: "Shaun Swanepoel", photoId: 39679619 },
  ],
  'verreauxs-eagle': [
    { photo: require('@/assets/species-more/verreauxs-eagle-2.webp'), by: "n_armstrong", photoId: 235256234 },
    { photo: require('@/assets/species-more/verreauxs-eagle-3.webp'), by: "Liezl van der Merwe", photoId: 285808009 },
  ],
  'african-crowned-eagle': [
    { photo: require('@/assets/species-more/african-crowned-eagle-2.webp'), by: "avocat", photoId: 657839353 },
    { photo: require('@/assets/species-more/african-crowned-eagle-3.webp'), by: "nevwright", photoId: 229442521 },
  ],
  'booted-eagle': [
    { photo: require('@/assets/species-more/booted-eagle-2.webp'), by: "bdhimes", photoId: 612186274 },
    { photo: require('@/assets/species-more/booted-eagle-3.webp'), by: "Timothy Whitehead", photoId: 256940225 },
  ],
  'ayress-hawk-eagle': [
    { photo: require('@/assets/species-more/ayress-hawk-eagle-2.webp'), by: "Erwin Sieben", photoId: 380558839 },
    { photo: require('@/assets/species-more/ayress-hawk-eagle-3.webp'), by: "Barry Stewart", photoId: 659688389 },
  ],
  'steppe-eagle': [
    { photo: require('@/assets/species-more/steppe-eagle-2.webp'), by: "Luis G Restrepo", photoId: 519007835 },
    { photo: require('@/assets/species-more/steppe-eagle-3.webp'), by: "scaup", photoId: 486361592 },
  ],
  'lesser-spotted-eagle': [
    { photo: require('@/assets/species-more/lesser-spotted-eagle-2.webp'), by: "Darren Obbard", photoId: 354973895 },
    { photo: require('@/assets/species-more/lesser-spotted-eagle-3.webp'), by: "i_c_riddell", photoId: 13628342 },
  ],
  'long-crested-eagle': [
    { photo: require('@/assets/species-more/long-crested-eagle-2.webp'), by: "Timothy Whitehead", photoId: 348636770 },
    { photo: require('@/assets/species-more/long-crested-eagle-3.webp'), by: "Annika Lindqvist", photoId: 48803285 },
  ],
  'osprey': [
    { photo: require('@/assets/species-more/osprey-2.webp'), by: "Tom Heijnen", photoId: 458913002 },
    { photo: require('@/assets/species-more/osprey-3.webp'), by: "Charlotte Kirchner", photoId: 334978206 },
  ],
  'white-backed-vulture': [
    { photo: require('@/assets/species-more/white-backed-vulture-2.webp'), by: "Tommy Andriollo", photoId: 69349273 },
    { photo: require('@/assets/species-more/white-backed-vulture-3.webp'), by: "Tim Kirsten", photoId: 303845989 },
  ],
  'lappet-faced-vulture': [
    { photo: require('@/assets/species-more/lappet-faced-vulture-2.webp'), by: "desertnaturalist", photoId: 69795356 },
    { photo: require('@/assets/species-more/lappet-faced-vulture-3.webp'), by: "Robin Fokker", photoId: 487501018 },
  ],
  'white-headed-vulture': [
    { photo: require('@/assets/species-more/white-headed-vulture-2.webp'), by: "Tommy Andriollo", photoId: 69348729 },
    { photo: require('@/assets/species-more/white-headed-vulture-3.webp'), by: "agujaceratops", photoId: 230254444 },
  ],
  'hooded-vulture': [
    { photo: require('@/assets/species-more/hooded-vulture-2.webp'), by: "relet", photoId: 299849335 },
    { photo: require('@/assets/species-more/hooded-vulture-3.webp'), by: "Mike Musgrave", photoId: 459880331 },
  ],
  'cape-vulture': [
    { photo: require('@/assets/species-more/cape-vulture-2.webp'), by: "agujaceratops", photoId: 230134140 },
    { photo: require('@/assets/species-more/cape-vulture-3.webp'), by: "Justin Ponder", photoId: 364202845 },
  ],
  'black-winged-kite': [
    { photo: require('@/assets/species-more/black-winged-kite-2.webp'), by: "agujaceratops", photoId: 230255199 },
    { photo: require('@/assets/species-more/black-winged-kite-3.webp'), by: "Andrew Deacon", photoId: 165111008 },
  ],
  'black-and-yellow-billed-kites': [
    { photo: require('@/assets/species-more/black-and-yellow-billed-kites-2.webp'), by: "nmoorhatch", photoId: 259410393 },
    { photo: require('@/assets/species-more/black-and-yellow-billed-kites-3.webp'), by: "Alan Manson", photoId: 446727645 },
  ],
  'african-harrier-hawk': [
    { photo: require('@/assets/species-more/african-harrier-hawk-2.webp'), by: "Tom Heijnen", photoId: 410942979 },
    { photo: require('@/assets/species-more/african-harrier-hawk-3.webp'), by: "Jakob Horz", photoId: 392992033 },
  ],
  'dark-chanting-goshawk': [
    { photo: require('@/assets/species-more/dark-chanting-goshawk-2.webp'), by: "Shedron Mukhumo", photoId: 376148336 },
    { photo: require('@/assets/species-more/dark-chanting-goshawk-3.webp'), by: "Andre Knocklein", photoId: 384464650 },
  ],
  'common-buzzard': [
    { photo: require('@/assets/species-more/common-buzzard-2.webp'), by: "Andrew Deacon", photoId: 60968090 },
    { photo: require('@/assets/species-more/common-buzzard-3.webp'), by: "Paul Hoekman", photoId: 450556751 },
  ],
  'lizard-buzzard': [
    { photo: require('@/assets/species-more/lizard-buzzard-2.webp'), by: "Sameer Shaik", photoId: 413831559 },
    { photo: require('@/assets/species-more/lizard-buzzard-3.webp'), by: "Annika Lindqvist", photoId: 48739519 },
  ],
  'jackal-buzzard': [
    { photo: require('@/assets/species-more/jackal-buzzard-2.webp'), by: "Bernard DUPONT", photoId: 568475745 },
    { photo: require('@/assets/species-more/jackal-buzzard-3.webp'), by: "Jacobus Retief", photoId: 436475491 },
  ],
  'european-honey-buzzard': [
    { photo: require('@/assets/species-more/european-honey-buzzard-2.webp'), by: "Lisa Hester", photoId: 410539674 },
    { photo: require('@/assets/species-more/european-honey-buzzard-3.webp'), by: "Charlotte Kirchner", photoId: 334627334 },
  ],
  'gabar-goshawk': [
    { photo: require('@/assets/species-more/gabar-goshawk-2.webp'), by: "avocat", photoId: 179909331 },
    { photo: require('@/assets/species-more/gabar-goshawk-3.webp'), by: "Daniela Orsmond", photoId: 464299740 },
  ],
  'shikra': [
    { photo: require('@/assets/species-more/shikra-2.webp'), by: "Laura Gaudette", photoId: 253611839 },
    { photo: require('@/assets/species-more/shikra-3.webp'), by: "Don Wellmann", photoId: 247133608 },
  ],
  'african-goshawk': [
    { photo: require('@/assets/species-more/african-goshawk-2.webp'), by: "Anna Stalcup", photoId: 615541412 },
    { photo: require('@/assets/species-more/african-goshawk-3.webp'), by: "John Lyakurwa", photoId: 44703540 },
  ],
  'little-sparrowhawk': [
    { photo: require('@/assets/species-more/little-sparrowhawk-2.webp'), by: "avocat", photoId: 610462796 },
    { photo: require('@/assets/species-more/little-sparrowhawk-3.webp'), by: "Marco Chan", photoId: 357237978 },
  ],
  'ovambo-sparrowhawk': [
    { photo: require('@/assets/species-more/ovambo-sparrowhawk-2.webp'), by: "bukoba_steve", photoId: 248329310 },
    { photo: require('@/assets/species-more/ovambo-sparrowhawk-3.webp'), by: "Nigel Voaden", photoId: 1506583 },
  ],
  'black-sparrowhawk': [
    { photo: require('@/assets/species-more/black-sparrowhawk-2.webp'), by: "Thomas Galewski", photoId: 475634324 },
    { photo: require('@/assets/species-more/black-sparrowhawk-3.webp'), by: "Sameer Shaik", photoId: 312261855 },
  ],
  'african-cuckoo-hawk': [
    { photo: require('@/assets/species-more/african-cuckoo-hawk-2.webp'), by: "Lucky Atabo", photoId: 119659239 },
    { photo: require('@/assets/species-more/african-cuckoo-hawk-3.webp'), by: "Valentin Moser", photoId: 336375047 },
  ],
  'montagus-harrier': [
    { photo: require('@/assets/species-more/montagus-harrier-2.webp'), by: "Diogo Luiz", photoId: 63011361 },
    { photo: require('@/assets/species-more/montagus-harrier-3.webp'), by: "Pål A. Olsvik", photoId: 250701971 },
  ],
  'pallid-harrier': [
    { photo: require('@/assets/species-more/pallid-harrier-2.webp'), by: "Sunny Zhang 张迎新", photoId: 383306739 },
    { photo: require('@/assets/species-more/pallid-harrier-3.webp'), by: "avocat", photoId: 180721632 },
  ],
  'african-marsh-harrier': [
    { photo: require('@/assets/species-more/african-marsh-harrier-2.webp'), by: "Rafael Würtemberger", photoId: 354048961 },
    { photo: require('@/assets/species-more/african-marsh-harrier-3.webp'), by: "Tommy Andriollo", photoId: 258528443 },
  ],
  'lanner-falcon': [
    { photo: require('@/assets/species-more/lanner-falcon-2.webp'), by: "Suhei Castro", photoId: 454821593 },
    { photo: require('@/assets/species-more/lanner-falcon-3.webp'), by: "Rosario Douglas", photoId: 489428962 },
  ],
  'peregrine-falcon': [
    { photo: require('@/assets/species-more/peregrine-falcon-2.webp'), by: "Diego Rubolini", photoId: 611231371 },
    { photo: require('@/assets/species-more/peregrine-falcon-3.webp'), by: "Jacobus Retief", photoId: 250415536 },
  ],
  'eurasian-hobby': [
    { photo: require('@/assets/species-more/eurasian-hobby-2.webp'), by: "John Barrow", photoId: 743230268 },
    { photo: require('@/assets/species-more/eurasian-hobby-3.webp'), by: "Alan Manson", photoId: 613126319 },
  ],
  'amur-falcon': [
    { photo: require('@/assets/species-more/amur-falcon-2.webp'), by: "Peter Archdale", photoId: 151039100 },
    { photo: require('@/assets/species-more/amur-falcon-3.webp'), by: "Henry de Lange", photoId: 361497608 },
  ],
  'lesser-kestrel': [
    { photo: require('@/assets/species-more/lesser-kestrel-2.webp'), by: "Nick Schaller", photoId: 15835252 },
    { photo: require('@/assets/species-more/lesser-kestrel-3.webp'), by: "Lisa Hester", photoId: 339679055 },
  ],
  'dickinsons-kestrel': [
    { photo: require('@/assets/species-more/dickinsons-kestrel-2.webp'), by: "William Stephens", photoId: 447875039 },
    { photo: require('@/assets/species-more/dickinsons-kestrel-3.webp'), by: "Anna Stalcup", photoId: 208541750 },
  ],
  'rock-kestrel': [
    { photo: require('@/assets/species-more/rock-kestrel-2.webp'), by: "Tom Field", photoId: 526878011 },
    { photo: require('@/assets/species-more/rock-kestrel-3.webp'), by: "Christiaan Viljoen", photoId: 84853568 },
  ],
  'verreauxs-eagle-owl': [
    { photo: require('@/assets/species-more/verreauxs-eagle-owl-2.webp'), by: "Stefan Wolmarans", photoId: 469676563 },
    { photo: require('@/assets/species-more/verreauxs-eagle-owl-3.webp'), by: "Clifford Davel", photoId: 149669877 },
  ],
  'pearl-spotted-owlet': [
    { photo: require('@/assets/species-more/pearl-spotted-owlet-2.webp'), by: "Andre Knocklein", photoId: 386939169 },
    { photo: require('@/assets/species-more/pearl-spotted-owlet-3.webp'), by: "Alan Manson", photoId: 448861743 },
  ],
  'african-scops-owl': [
    { photo: require('@/assets/species-more/african-scops-owl-2.webp'), by: "Justin Ponder", photoId: 175183714 },
    { photo: require('@/assets/species-more/african-scops-owl-3.webp'), by: "Wynand Uys", photoId: 13753268 },
  ],
  'western-barn-owl': [
    { photo: require('@/assets/species-more/western-barn-owl-2.webp'), by: "scaup", photoId: 350010680 },
    { photo: require('@/assets/species-more/western-barn-owl-3.webp'), by: "patrickc", photoId: 18424254 },
  ],
  'spotted-eagle-owl': [
    { photo: require('@/assets/species-more/spotted-eagle-owl-2.webp'), by: "Gonzalo Roget", photoId: 39046144 },
    { photo: require('@/assets/species-more/spotted-eagle-owl-3.webp'), by: "Gonzalo Roget", photoId: 39046128 },
  ],
  'southern-white-faced-owl': [
    { photo: require('@/assets/species-more/southern-white-faced-owl-2.webp'), by: "scaup", photoId: 349742087 },
    { photo: require('@/assets/species-more/southern-white-faced-owl-3.webp'), by: "Justin Ponder", photoId: 154521281 },
  ],
  'african-barred-owlet': [
    { photo: require('@/assets/species-more/african-barred-owlet-2.webp'), by: "biogeek", photoId: 606258905 },
    { photo: require('@/assets/species-more/african-barred-owlet-3.webp'), by: "scaup", photoId: 349742081 },
  ],
  'african-wood-owl': [
    { photo: require('@/assets/species-more/african-wood-owl-2.webp'), by: "Paul Hoekman", photoId: 301734039 },
    { photo: require('@/assets/species-more/african-wood-owl-3.webp'), by: "Mike Musgrave", photoId: 459726517 },
  ],
  'marsh-owl': [
    { photo: require('@/assets/species-more/marsh-owl-2.webp'), by: "Adrien Jailloux", photoId: 608938580 },
    { photo: require('@/assets/species-more/marsh-owl-3.webp'), by: "i_c_riddell", photoId: 11701014 },
  ],
  'pels-fishing-owl': [
    { photo: require('@/assets/species-more/pels-fishing-owl-2.webp'), by: "Julien Renoult", photoId: 56287561 },
    { photo: require('@/assets/species-more/pels-fishing-owl-3.webp'), by: "Wynand Uys", photoId: 15296027 },
  ],
  'secretarybird': [
    { photo: require('@/assets/species-more/secretarybird-2.webp'), by: "Karen Eichholz", photoId: 364011639 },
    { photo: require('@/assets/species-more/secretarybird-3.webp'), by: "Robin Fokker", photoId: 489721563 },
  ],
  'southern-ground-hornbill': [
    { photo: require('@/assets/species-more/southern-ground-hornbill-2.webp'), by: "Dan Vickers", photoId: 463172639 },
    { photo: require('@/assets/species-more/southern-ground-hornbill-3.webp'), by: "Tom Heijnen", photoId: 403842781 },
  ],
  'kori-bustard': [
    { photo: require('@/assets/species-more/kori-bustard-2.webp'), by: "Wynand Uys", photoId: 110743890 },
    { photo: require('@/assets/species-more/kori-bustard-3.webp'), by: "Andrew Deacon", photoId: 24064948 },
  ],
  'red-crested-korhaan': [
    { photo: require('@/assets/species-more/red-crested-korhaan-2.webp'), by: "Christiaan Viljoen", photoId: 360547950 },
    { photo: require('@/assets/species-more/red-crested-korhaan-3.webp'), by: "relet", photoId: 299845465 },
  ],
  'common-ostrich': [
    { photo: require('@/assets/species-more/common-ostrich-2.webp'), by: "Tom Heijnen", photoId: 410703952 },
    { photo: require('@/assets/species-more/common-ostrich-3.webp'), by: "nmoorhatch", photoId: 64082413 },
  ],
  'helmeted-guineafowl': [
    { photo: require('@/assets/species-more/helmeted-guineafowl-2.webp'), by: "B Jaeger-Stanley", photoId: 239098090 },
    { photo: require('@/assets/species-more/helmeted-guineafowl-3.webp'), by: "Alec McClay", photoId: 151726330 },
  ],
  'swainsons-spurfowl': [
    { photo: require('@/assets/species-more/swainsons-spurfowl-2.webp'), by: "Paul Hoekman", photoId: 504234570 },
    { photo: require('@/assets/species-more/swainsons-spurfowl-3.webp'), by: "Todd Boland", photoId: 114209989 },
  ],
  'natal-spurfowl': [
    { photo: require('@/assets/species-more/natal-spurfowl-2.webp'), by: "Alan Manson", photoId: 248563735 },
    { photo: require('@/assets/species-more/natal-spurfowl-3.webp'), by: "Paul Hoekman", photoId: 504234610 },
  ],
  'crested-francolin': [
    { photo: require('@/assets/species-more/crested-francolin-2.webp'), by: "Justin Ponder", photoId: 175604920 },
    { photo: require('@/assets/species-more/crested-francolin-3.webp'), by: "Todd Boland", photoId: 114012010 },
  ],
  'double-banded-sandgrouse': [
    { photo: require('@/assets/species-more/double-banded-sandgrouse-2.webp'), by: "Tom Heijnen", photoId: 403828021 },
    { photo: require('@/assets/species-more/double-banded-sandgrouse-3.webp'), by: "Henry de Lange", photoId: 155325404 },
  ],
  'crested-guineafowl': [
    { photo: require('@/assets/species-more/crested-guineafowl-2.webp'), by: "Nick Schaller", photoId: 1360841 },
    { photo: require('@/assets/species-more/crested-guineafowl-3.webp'), by: "wang cai", photoId: 230472651 },
  ],
  'saddle-billed-stork': [
    { photo: require('@/assets/species-more/saddle-billed-stork-2.webp'), by: "Alan Manson", photoId: 334125135 },
    { photo: require('@/assets/species-more/saddle-billed-stork-3.webp'), by: "Bud Lensing", photoId: 432601768 },
  ],
  'marabou-stork': [
    { photo: require('@/assets/species-more/marabou-stork-2.webp'), by: "scaup", photoId: 484513595 },
    { photo: require('@/assets/species-more/marabou-stork-3.webp'), by: "Tim Kirsten", photoId: 458163987 },
  ],
  'yellow-billed-stork': [
    { photo: require('@/assets/species-more/yellow-billed-stork-2.webp'), by: "Cullen Hanks", photoId: 248729640 },
    { photo: require('@/assets/species-more/yellow-billed-stork-3.webp'), by: "Sevin Dee", photoId: 454339225 },
  ],
  'african-woolly-necked-stork': [
    { photo: require('@/assets/species-more/african-woolly-necked-stork-2.webp'), by: "Karen Eichholz", photoId: 362230178 },
    { photo: require('@/assets/species-more/african-woolly-necked-stork-3.webp'), by: "Jakob Horz", photoId: 411568748 },
  ],
  'african-openbill': [
    { photo: require('@/assets/species-more/african-openbill-2.webp'), by: "Ben Costamagna", photoId: 330539479 },
    { photo: require('@/assets/species-more/african-openbill-3.webp'), by: "nmoorhatch", photoId: 63589772 },
  ],
  'goliath-heron': [
    { photo: require('@/assets/species-more/goliath-heron-2.webp'), by: "Tom Heijnen", photoId: 410640080 },
    { photo: require('@/assets/species-more/goliath-heron-3.webp'), by: "Carrie Powers", photoId: 222669954 },
  ],
  'grey-heron': [
    { photo: require('@/assets/species-more/grey-heron-2.webp'), by: "Alan Manson", photoId: 248201282 },
    { photo: require('@/assets/species-more/grey-heron-3.webp'), by: "agujaceratops", photoId: 230139598 },
  ],
  'great-egret': [
    { photo: require('@/assets/species-more/great-egret-2.webp'), by: "Alan Manson", photoId: 239689249 },
    { photo: require('@/assets/species-more/great-egret-3.webp'), by: "Mark Bolnik", photoId: 166091984 },
  ],
  'striated-heron': [
    { photo: require('@/assets/species-more/striated-heron-2.webp'), by: "Stefan Wolmarans", photoId: 452262457 },
    { photo: require('@/assets/species-more/striated-heron-3.webp'), by: "katuchka", photoId: 292397808 },
  ],
  'hamerkop': [
    { photo: require('@/assets/species-more/hamerkop-2.webp'), by: "scaup", photoId: 484513493 },
    { photo: require('@/assets/species-more/hamerkop-3.webp'), by: "Tom Heijnen", photoId: 410942163 },
  ],
  'egyptian-goose': [
    { photo: require('@/assets/species-more/egyptian-goose-2.webp'), by: "Andrew Campbell", photoId: 194907105 },
    { photo: require('@/assets/species-more/egyptian-goose-3.webp'), by: "Ben Costamagna", photoId: 328004912 },
  ],
  'white-faced-whistling-duck': [
    { photo: require('@/assets/species-more/white-faced-whistling-duck-2.webp'), by: "Manuel R Popp", photoId: 254663650 },
    { photo: require('@/assets/species-more/white-faced-whistling-duck-3.webp'), by: "Andrew Deacon", photoId: 337262467 },
  ],
  'african-jacana': [
    { photo: require('@/assets/species-more/african-jacana-2.webp'), by: "Andrew Deacon", photoId: 57393316 },
    { photo: require('@/assets/species-more/african-jacana-3.webp'), by: "Karen Eichholz", photoId: 361518749 },
  ],
  'black-crake': [
    { photo: require('@/assets/species-more/black-crake-2.webp'), by: "Bernard DUPONT", photoId: 463434068 },
    { photo: require('@/assets/species-more/black-crake-3.webp'), by: "Paul Hoekman", photoId: 325199236 },
  ],
  'water-thick-knee': [
    { photo: require('@/assets/species-more/water-thick-knee-2.webp'), by: "Karen Eichholz", photoId: 362230951 },
    { photo: require('@/assets/species-more/water-thick-knee-3.webp'), by: "Dan Vickers", photoId: 463640338 },
  ],
  'black-winged-stilt': [
    { photo: require('@/assets/species-more/black-winged-stilt-2.webp'), by: "Robin Fokker", photoId: 487886079 },
    { photo: require('@/assets/species-more/black-winged-stilt-3.webp'), by: "nmoorhatch", photoId: 259758716 },
  ],
  'blacksmith-lapwing': [
    { photo: require('@/assets/species-more/blacksmith-lapwing-2.webp'), by: "Mario Bassini", photoId: 242018068 },
    { photo: require('@/assets/species-more/blacksmith-lapwing-3.webp'), by: "Rosario Douglas", photoId: 341723031 },
  ],
  'crowned-lapwing': [
    { photo: require('@/assets/species-more/crowned-lapwing-2.webp'), by: "Alan Manson", photoId: 249382045 },
    { photo: require('@/assets/species-more/crowned-lapwing-3.webp'), by: "Andrew Campbell", photoId: 194907137 },
  ],
  'three-banded-plover': [
    { photo: require('@/assets/species-more/three-banded-plover-2.webp'), by: "Alan Manson", photoId: 331179571 },
    { photo: require('@/assets/species-more/three-banded-plover-3.webp'), by: "Paul Hoekman", photoId: 504667169 },
  ],
  'african-spoonbill': [
    { photo: require('@/assets/species-more/african-spoonbill-2.webp'), by: "Karen Eichholz", photoId: 362230175 },
    { photo: require('@/assets/species-more/african-spoonbill-3.webp'), by: "Carrie Powers", photoId: 210287448 },
  ],
  'reed-cormorant': [
    { photo: require('@/assets/species-more/reed-cormorant-2.webp'), by: "Diego Carús", photoId: 27211471 },
    { photo: require('@/assets/species-more/reed-cormorant-3.webp'), by: "Andrew Deacon", photoId: 337263088 },
  ],
  'african-pied-wagtail': [
    { photo: require('@/assets/species-more/african-pied-wagtail-2.webp'), by: "nmoorhatch", photoId: 59731959 },
    { photo: require('@/assets/species-more/african-pied-wagtail-3.webp'), by: "wang cai", photoId: 230465156 },
  ],
  'african-swamphen': [
    { photo: require('@/assets/species-more/african-swamphen-2.webp'), by: "Jacobus Retief", photoId: 411423167 },
    { photo: require('@/assets/species-more/african-swamphen-3.webp'), by: "Matthew Fainman", photoId: 130688420 },
  ],
  'african-pygmy-goose': [
    { photo: require('@/assets/species-more/african-pygmy-goose-2.webp'), by: "Christiaan Viljoen", photoId: 230359482 },
    { photo: require('@/assets/species-more/african-pygmy-goose-3.webp'), by: "Brook", photoId: 368496565 },
  ],
  'purple-heron': [
    { photo: require('@/assets/species-more/purple-heron-2.webp'), by: "Justin Ponder", photoId: 69735769 },
    { photo: require('@/assets/species-more/purple-heron-3.webp'), by: "Andre Knocklein", photoId: 384865015 },
  ],
  'lilac-breasted-roller': [
    { photo: require('@/assets/species-more/lilac-breasted-roller-2.webp'), by: "Sevin Dee", photoId: 440268896 },
    { photo: require('@/assets/species-more/lilac-breasted-roller-3.webp'), by: "linkie", photoId: 377071866 },
  ],
  'european-roller': [
    { photo: require('@/assets/species-more/european-roller-2.webp'), by: "Justin Ponder", photoId: 285151402 },
    { photo: require('@/assets/species-more/european-roller-3.webp'), by: "Rosario Douglas", photoId: 486957534 },
  ],
  'purple-roller': [
    { photo: require('@/assets/species-more/purple-roller-2.webp'), by: "desertnaturalist", photoId: 481851913 },
    { photo: require('@/assets/species-more/purple-roller-3.webp'), by: "Robert Taylor", photoId: 15424250 },
  ],
  'woodland-kingfisher': [
    { photo: require('@/assets/species-more/woodland-kingfisher-2.webp'), by: "Jakob Horz", photoId: 392992264 },
    { photo: require('@/assets/species-more/woodland-kingfisher-3.webp'), by: "scaup", photoId: 484180544 },
  ],
  'brown-hooded-kingfisher': [
    { photo: require('@/assets/species-more/brown-hooded-kingfisher-2.webp'), by: "relet", photoId: 299840618 },
    { photo: require('@/assets/species-more/brown-hooded-kingfisher-3.webp'), by: "Paul Hoekman", photoId: 450776463 },
  ],
  'pied-kingfisher': [
    { photo: require('@/assets/species-more/pied-kingfisher-2.webp'), by: "Mark Bolnik", photoId: 165936257 },
    { photo: require('@/assets/species-more/pied-kingfisher-3.webp'), by: "Justin Ponder", photoId: 324408271 },
  ],
  'giant-kingfisher': [
    { photo: require('@/assets/species-more/giant-kingfisher-2.webp'), by: "Alan Manson", photoId: 446726265 },
    { photo: require('@/assets/species-more/giant-kingfisher-3.webp'), by: "Peter Archdale", photoId: 246928111 },
  ],
  'malachite-kingfisher': [
    { photo: require('@/assets/species-more/malachite-kingfisher-2.webp'), by: "Tom Heijnen", photoId: 410705774 },
    { photo: require('@/assets/species-more/malachite-kingfisher-3.webp'), by: "Paul Hoekman", photoId: 429966723 },
  ],
  'white-fronted-bee-eater': [
    { photo: require('@/assets/species-more/white-fronted-bee-eater-2.webp'), by: "Carrie Powers", photoId: 208689881 },
    { photo: require('@/assets/species-more/white-fronted-bee-eater-3.webp'), by: "nmoorhatch", photoId: 64081916 },
  ],
  'little-bee-eater': [
    { photo: require('@/assets/species-more/little-bee-eater-2.webp'), by: "Todd Boland", photoId: 114286263 },
    { photo: require('@/assets/species-more/little-bee-eater-3.webp'), by: "Tom Heijnen", photoId: 403375847 },
  ],
  'southern-carmine-bee-eater': [
    { photo: require('@/assets/species-more/southern-carmine-bee-eater-2.webp'), by: "Rosario Douglas", photoId: 486960216 },
    { photo: require('@/assets/species-more/southern-carmine-bee-eater-3.webp'), by: "Nick Block", photoId: 252148209 },
  ],
  'european-bee-eater': [
    { photo: require('@/assets/species-more/european-bee-eater-2.webp'), by: "Alan Manson", photoId: 334347305 },
    { photo: require('@/assets/species-more/european-bee-eater-3.webp'), by: "Rosario Douglas", photoId: 486866287 },
  ],
  'broad-billed-roller': [
    { photo: require('@/assets/species-more/broad-billed-roller-2.webp'), by: "Christiaan Viljoen", photoId: 343444508 },
    { photo: require('@/assets/species-more/broad-billed-roller-3.webp'), by: "Andrew Deacon", photoId: 15128254 },
  ],
  'racket-tailed-roller': [
    { photo: require('@/assets/species-more/racket-tailed-roller-2.webp'), by: "Peter Archdale", photoId: 434383358 },
    { photo: require('@/assets/species-more/racket-tailed-roller-3.webp'), by: "Tom Field", photoId: 476977598 },
  ],
  'striped-kingfisher': [
    { photo: require('@/assets/species-more/striped-kingfisher-2.webp'), by: "katuchka", photoId: 330957743 },
    { photo: require('@/assets/species-more/striped-kingfisher-3.webp'), by: "Karen Eichholz", photoId: 366316258 },
  ],
  'grey-headed-kingfisher': [
    { photo: require('@/assets/species-more/grey-headed-kingfisher-2.webp'), by: "Andrew Deacon", photoId: 337086237 },
    { photo: require('@/assets/species-more/grey-headed-kingfisher-3.webp'), by: "Alan Manson", photoId: 247983058 },
  ],
  'african-pygmy-kingfisher': [
    { photo: require('@/assets/species-more/african-pygmy-kingfisher-2.webp'), by: "Justin Ponder", photoId: 63170270 },
    { photo: require('@/assets/species-more/african-pygmy-kingfisher-3.webp'), by: "katuchka", photoId: 90926477 },
  ],
  'half-collared-kingfisher': [
    { photo: require('@/assets/species-more/half-collared-kingfisher-2.webp'), by: "Henry de Lange", photoId: 14614909 },
    { photo: require('@/assets/species-more/half-collared-kingfisher-3.webp'), by: "Peter Archdale", photoId: 227173100 },
  ],
  'blue-cheeked-bee-eater': [
    { photo: require('@/assets/species-more/blue-cheeked-bee-eater-2.webp'), by: "scaup", photoId: 476466365 },
    { photo: require('@/assets/species-more/blue-cheeked-bee-eater-3.webp'), by: "Justin Ponder", photoId: 471201323 },
  ],
  'swallow-tailed-bee-eater': [
    { photo: require('@/assets/species-more/swallow-tailed-bee-eater-2.webp'), by: "Antoine Thivolle", photoId: 474314236 },
    { photo: require('@/assets/species-more/swallow-tailed-bee-eater-3.webp'), by: "Ryan van Huyssteen", photoId: 345004151 },
  ],
  'southern-yellow-billed-hornbill': [
    { photo: require('@/assets/species-more/southern-yellow-billed-hornbill-2.webp'), by: "gwar", photoId: 456712539 },
    { photo: require('@/assets/species-more/southern-yellow-billed-hornbill-3.webp'), by: "B Jaeger-Stanley", photoId: 239015785 },
  ],
  'southern-red-billed-hornbill': [
    { photo: require('@/assets/species-more/southern-red-billed-hornbill-2.webp'), by: "Alan Manson", photoId: 331180075 },
    { photo: require('@/assets/species-more/southern-red-billed-hornbill-3.webp'), by: "Abby Darrah", photoId: 165418091 },
  ],
  'african-grey-hornbill': [
    { photo: require('@/assets/species-more/african-grey-hornbill-2.webp'), by: "Tom Heijnen", photoId: 410724347 },
    { photo: require('@/assets/species-more/african-grey-hornbill-3.webp'), by: "Andrew Campbell", photoId: 195167905 },
  ],
  'african-hoopoe': [
    { photo: require('@/assets/species-more/african-hoopoe-2.webp'), by: "Andrew Campbell", photoId: 194051684 },
    { photo: require('@/assets/species-more/african-hoopoe-3.webp'), by: "Charlie Barber", photoId: 332578351 },
  ],
  'green-wood-hoopoe': [
    { photo: require('@/assets/species-more/green-wood-hoopoe-2.webp'), by: "Karen Eichholz", photoId: 344974718 },
    { photo: require('@/assets/species-more/green-wood-hoopoe-3.webp'), by: "gwar", photoId: 406097826 },
  ],
  'crested-barbet': [
    { photo: require('@/assets/species-more/crested-barbet-2.webp'), by: "Andrew Deacon", photoId: 24065683 },
    { photo: require('@/assets/species-more/crested-barbet-3.webp'), by: "Alan Manson", photoId: 446728380 },
  ],
  'black-collared-barbet': [
    { photo: require('@/assets/species-more/black-collared-barbet-2.webp'), by: "Paul Hoekman", photoId: 429964661 },
    { photo: require('@/assets/species-more/black-collared-barbet-3.webp'), by: "wang cai", photoId: 230012000 },
  ],
  'grey-go-away-bird': [
    { photo: require('@/assets/species-more/grey-go-away-bird-2.webp'), by: "Tom Heijnen", photoId: 403942064 },
    { photo: require('@/assets/species-more/grey-go-away-bird-3.webp'), by: "B Jaeger-Stanley", photoId: 239096970 },
  ],
  'purple-crested-turaco': [
    { photo: require('@/assets/species-more/purple-crested-turaco-2.webp'), by: "Gonzalo Roget", photoId: 38956633 },
    { photo: require('@/assets/species-more/purple-crested-turaco-3.webp'), by: "Shaun Swanepoel", photoId: 337832281 },
  ],
  'brown-headed-parrot': [
    { photo: require('@/assets/species-more/brown-headed-parrot-2.webp'), by: "Tom Heijnen", photoId: 410712375 },
    { photo: require('@/assets/species-more/brown-headed-parrot-3.webp'), by: "Gonzalo Roget", photoId: 38698014 },
  ],
  'burchells-coucal': [
    { photo: require('@/assets/species-more/burchells-coucal-2.webp'), by: "nmoorhatch", photoId: 61151461 },
    { photo: require('@/assets/species-more/burchells-coucal-3.webp'), by: "Andrew Deacon", photoId: 71904831 },
  ],
  'narina-trogon': [
    { photo: require('@/assets/species-more/narina-trogon-2.webp'), by: "Don Wellmann", photoId: 457118873 },
    { photo: require('@/assets/species-more/narina-trogon-3.webp'), by: "Sameer Shaik", photoId: 301778051 },
  ],
  'trumpeter-hornbill': [
    { photo: require('@/assets/species-more/trumpeter-hornbill-2.webp'), by: "Peter Archdale", photoId: 246927792 },
    { photo: require('@/assets/species-more/trumpeter-hornbill-3.webp'), by: "Justin Ponder", photoId: 173973058 },
  ],
  'african-green-pigeon': [
    { photo: require('@/assets/species-more/african-green-pigeon-2.webp'), by: "Scott Loarie", photoId: 25746 },
    { photo: require('@/assets/species-more/african-green-pigeon-3.webp'), by: "Andrew Campbell", photoId: 194907029 },
  ],
  'emerald-spotted-wood-dove': [
    { photo: require('@/assets/species-more/emerald-spotted-wood-dove-2.webp'), by: "Andrew Deacon", photoId: 433760586 },
    { photo: require('@/assets/species-more/emerald-spotted-wood-dove-3.webp'), by: "Bruno - Yolande Zanette", photoId: 507321646 },
  ],
  'namaqua-dove': [
    { photo: require('@/assets/species-more/namaqua-dove-2.webp'), by: "Paul Hoekman", photoId: 396958923 },
    { photo: require('@/assets/species-more/namaqua-dove-3.webp'), by: "Darren Obbard", photoId: 565739674 },
  ],
  'diederik-cuckoo': [
    { photo: require('@/assets/species-more/diederik-cuckoo-2.webp'), by: "Andrew Deacon", photoId: 347919737 },
    { photo: require('@/assets/species-more/diederik-cuckoo-3.webp'), by: "scaup", photoId: 486337526 },
  ],
  'klaass-cuckoo': [
    { photo: require('@/assets/species-more/klaass-cuckoo-2.webp'), by: "David Rosenthal", photoId: 15365500 },
    { photo: require('@/assets/species-more/klaass-cuckoo-3.webp'), by: "Sunčana Bradley", photoId: 150882252 },
  ],
  'jacobin-cuckoo': [
    { photo: require('@/assets/species-more/jacobin-cuckoo-2.webp'), by: "Justin Ponder", photoId: 173972851 },
    { photo: require('@/assets/species-more/jacobin-cuckoo-3.webp'), by: "Paul Hoekman", photoId: 450764588 },
  ],
  'orange-breasted-bushshrike': [
    { photo: require('@/assets/species-more/orange-breasted-bushshrike-2.webp'), by: "Лариса Артемьева", photoId: 482430415 },
    { photo: require('@/assets/species-more/orange-breasted-bushshrike-3.webp'), by: "Carrie Powers", photoId: 221926395 },
  ],
  'grey-headed-bushshrike': [
    { photo: require('@/assets/species-more/grey-headed-bushshrike-2.webp'), by: "Andrew Deacon", photoId: 291921025 },
    { photo: require('@/assets/species-more/grey-headed-bushshrike-3.webp'), by: "Sameer Shaik", photoId: 229305329 },
  ],
  'red-faced-mousebird': [
    { photo: require('@/assets/species-more/red-faced-mousebird-2.webp'), by: "Fred Derks", photoId: 590802862 },
    { photo: require('@/assets/species-more/red-faced-mousebird-3.webp'), by: "Leonardo Rapisarda", photoId: 544179013 },
  ],
  'bearded-woodpecker': [
    { photo: require('@/assets/species-more/bearded-woodpecker-2.webp'), by: "Bud Lensing", photoId: 432502604 },
    { photo: require('@/assets/species-more/bearded-woodpecker-3.webp'), by: "Carrie Powers", photoId: 207138626 },
  ],
  'golden-tailed-woodpecker': [
    { photo: require('@/assets/species-more/golden-tailed-woodpecker-2.webp'), by: "Justin Ponder", photoId: 70330828 },
    { photo: require('@/assets/species-more/golden-tailed-woodpecker-3.webp'), by: "Andrew Deacon", photoId: 15922769 },
  ],
  'cardinal-woodpecker': [
    { photo: require('@/assets/species-more/cardinal-woodpecker-2.webp'), by: "scaup", photoId: 486361613 },
    { photo: require('@/assets/species-more/cardinal-woodpecker-3.webp'), by: "Carrie Powers", photoId: 222670850 },
  ],
  'yellow-fronted-tinkerbird': [
    { photo: require('@/assets/species-more/yellow-fronted-tinkerbird-2.webp'), by: "Timothy Whitehead", photoId: 441250864 },
    { photo: require('@/assets/species-more/yellow-fronted-tinkerbird-3.webp'), by: "avocat", photoId: 602847388 },
  ],
  'cape-starling': [
    { photo: require('@/assets/species-more/cape-starling-2.webp'), by: "Ioannis Magouras", photoId: 250133540 },
    { photo: require('@/assets/species-more/cape-starling-3.webp'), by: "Manuel Schwarz", photoId: 109631910 },
  ],
  'greater-blue-eared-starling': [
    { photo: require('@/assets/species-more/greater-blue-eared-starling-2.webp'), by: "Juvia Heuchert", photoId: 214018623 },
    { photo: require('@/assets/species-more/greater-blue-eared-starling-3.webp'), by: "scaup", photoId: 486337597 },
  ],
  'burchells-starling': [
    { photo: require('@/assets/species-more/burchells-starling-2.webp'), by: "Abby Darrah", photoId: 165424966 },
    { photo: require('@/assets/species-more/burchells-starling-3.webp'), by: "nmoorhatch", photoId: 259417075 },
  ],
  'violet-backed-starling': [
    { photo: require('@/assets/species-more/violet-backed-starling-2.webp'), by: "Justin Ponder", photoId: 70487370 },
    { photo: require('@/assets/species-more/violet-backed-starling-3.webp'), by: "Alec McClay", photoId: 151438669 },
  ],
  'red-billed-oxpecker': [
    { photo: require('@/assets/species-more/red-billed-oxpecker-2.webp'), by: "Andrew Deacon", photoId: 338216271 },
    { photo: require('@/assets/species-more/red-billed-oxpecker-3.webp'), by: "Ben Costamagna", photoId: 327470797 },
  ],
  'yellow-billed-oxpecker': [
    { photo: require('@/assets/species-more/yellow-billed-oxpecker-2.webp'), by: "Andrew Deacon", photoId: 452716768 },
    { photo: require('@/assets/species-more/yellow-billed-oxpecker-3.webp'), by: "Andre Knocklein", photoId: 386946634 },
  ],
  'magpie-shrike': [
    { photo: require('@/assets/species-more/magpie-shrike-2.webp'), by: "Paula Zermoglio", photoId: 498278257 },
    { photo: require('@/assets/species-more/magpie-shrike-3.webp'), by: "Justin Ponder", photoId: 324407123 },
  ],
  'fork-tailed-drongo': [
    { photo: require('@/assets/species-more/fork-tailed-drongo-2.webp'), by: "Shaun Swanepoel", photoId: 39778565 },
    { photo: require('@/assets/species-more/fork-tailed-drongo-3.webp'), by: "Alan Manson", photoId: 448899846 },
  ],
  'blue-waxbill': [
    { photo: require('@/assets/species-more/blue-waxbill-2.webp'), by: "Clifford Davel", photoId: 172849990 },
    { photo: require('@/assets/species-more/blue-waxbill-3.webp'), by: "Justin Ponder", photoId: 278331502 },
  ],
  'red-billed-buffalo-weaver': [
    { photo: require('@/assets/species-more/red-billed-buffalo-weaver-2.webp'), by: "Todd Boland", photoId: 114286691 },
    { photo: require('@/assets/species-more/red-billed-buffalo-weaver-3.webp'), by: "Andrew Deacon", photoId: 338216026 },
  ],
  'black-headed-oriole': [
    { photo: require('@/assets/species-more/black-headed-oriole-2.webp'), by: "Michiel de Groot", photoId: 37802952 },
    { photo: require('@/assets/species-more/black-headed-oriole-3.webp'), by: "Andrew Deacon", photoId: 72302108 },
  ],
  'mevess-starling': [
    { photo: require('@/assets/species-more/mevess-starling-2.webp'), by: "Cole Wolf", photoId: 324918721 },
    { photo: require('@/assets/species-more/mevess-starling-3.webp'), by: "agujaceratops", photoId: 230131219 },
  ],
  'scarlet-chested-sunbird': [
    { photo: require('@/assets/species-more/scarlet-chested-sunbird-2.webp'), by: "nmoorhatch", photoId: 66222569 },
    { photo: require('@/assets/species-more/scarlet-chested-sunbird-3.webp'), by: "nmoorhatch", photoId: 66222465 },
  ],
  'marico-sunbird': [
    { photo: require('@/assets/species-more/marico-sunbird-2.webp'), by: "Clifford Davel", photoId: 148712789 },
    { photo: require('@/assets/species-more/marico-sunbird-3.webp'), by: "Carrie Powers", photoId: 210286392 },
  ],
  'white-bellied-sunbird': [
    { photo: require('@/assets/species-more/white-bellied-sunbird-2.webp'), by: "Wynand Uys", photoId: 217899512 },
    { photo: require('@/assets/species-more/white-bellied-sunbird-3.webp'), by: "Alan Manson", photoId: 448900483 },
  ],
  'collared-sunbird': [
    { photo: require('@/assets/species-more/collared-sunbird-2.webp'), by: "Justin Ponder", photoId: 70782698 },
    { photo: require('@/assets/species-more/collared-sunbird-3.webp'), by: "Justin Ponder", photoId: 70199970 },
  ],
  'purple-banded-sunbird': [
    { photo: require('@/assets/species-more/purple-banded-sunbird-2.webp'), by: "Alan Manson", photoId: 331179630 },
    { photo: require('@/assets/species-more/purple-banded-sunbird-3.webp'), by: "katuchka", photoId: 285607295 },
  ],
  'african-paradise-flycatcher': [
    { photo: require('@/assets/species-more/african-paradise-flycatcher-2.webp'), by: "Alan Manson", photoId: 445755743 },
    { photo: require('@/assets/species-more/african-paradise-flycatcher-3.webp'), by: "Rosario Douglas", photoId: 487892875 },
  ],
  'white-browed-robin-chat': [
    { photo: require('@/assets/species-more/white-browed-robin-chat-2.webp'), by: "Peter Archdale", photoId: 250426718 },
    { photo: require('@/assets/species-more/white-browed-robin-chat-3.webp'), by: "Justin Ponder", photoId: 175181883 },
  ],
  'red-capped-robin-chat': [
    { photo: require('@/assets/species-more/red-capped-robin-chat-2.webp'), by: "Tom Heijnen", photoId: 403377221 },
    { photo: require('@/assets/species-more/red-capped-robin-chat-3.webp'), by: "Andrew Deacon", photoId: 153601920 },
  ],
  'red-backed-shrike': [
    { photo: require('@/assets/species-more/red-backed-shrike-2.webp'), by: "Alan Manson", photoId: 247338134 },
    { photo: require('@/assets/species-more/red-backed-shrike-3.webp'), by: "Alec McClay", photoId: 152284808 },
  ],
  'chinspot-batis': [
    { photo: require('@/assets/species-more/chinspot-batis-2.webp'), by: "gwar", photoId: 399941175 },
    { photo: require('@/assets/species-more/chinspot-batis-3.webp'), by: "nmoorhatch", photoId: 66159333 },
  ],
  'wire-tailed-swallow': [
    { photo: require('@/assets/species-more/wire-tailed-swallow-2.webp'), by: "Tom Heijnen", photoId: 403377378 },
    { photo: require('@/assets/species-more/wire-tailed-swallow-3.webp'), by: "Justin Ponder", photoId: 175606567 },
  ],
  'lesser-striped-swallow': [
    { photo: require('@/assets/species-more/lesser-striped-swallow-2.webp'), by: "Alan Manson", photoId: 331179587 },
    { photo: require('@/assets/species-more/lesser-striped-swallow-3.webp'), by: "Andrew Campbell", photoId: 196403147 },
  ],
  'yellow-throated-longclaw': [
    { photo: require('@/assets/species-more/yellow-throated-longclaw-2.webp'), by: "Andrew Deacon", photoId: 292552404 },
    { photo: require('@/assets/species-more/yellow-throated-longclaw-3.webp'), by: "Andrew Deacon", photoId: 336983999 },
  ],
  'yellow-fronted-canary': [
    { photo: require('@/assets/species-more/yellow-fronted-canary-2.webp'), by: "Tom Heijnen", photoId: 403378001 },
    { photo: require('@/assets/species-more/yellow-fronted-canary-3.webp'), by: "Karen Eichholz", photoId: 364010494 },
  ],
  'golden-breasted-bunting': [
    { photo: require('@/assets/species-more/golden-breasted-bunting-2.webp'), by: "Andrew Campbell", photoId: 194906997 },
    { photo: require('@/assets/species-more/golden-breasted-bunting-3.webp'), by: "Andrew Campbell", photoId: 194906944 },
  ],
  'green-winged-pytilia': [
    { photo: require('@/assets/species-more/green-winged-pytilia-2.webp'), by: "Carrie Powers", photoId: 260865167 },
    { photo: require('@/assets/species-more/green-winged-pytilia-3.webp'), by: "Peter Archdale", photoId: 246699056 },
  ],
  'red-billed-firefinch': [
    { photo: require('@/assets/species-more/red-billed-firefinch-2.webp'), by: "Alan Manson", photoId: 238668108 },
    { photo: require('@/assets/species-more/red-billed-firefinch-3.webp'), by: "Carrie Powers", photoId: 208258837 },
  ],
  'jamesons-firefinch': [
    { photo: require('@/assets/species-more/jamesons-firefinch-2.webp'), by: "Carrie Powers", photoId: 208689508 },
    { photo: require('@/assets/species-more/jamesons-firefinch-3.webp'), by: "Bud Lensing", photoId: 432436418 },
  ],
  'southern-red-bishop': [
    { photo: require('@/assets/species-more/southern-red-bishop-2.webp'), by: "Christiaan Viljoen", photoId: 341061200 },
  ],
  'white-winged-widowbird': [
    { photo: require('@/assets/species-more/white-winged-widowbird-2.webp'), by: "Alan Manson", photoId: 249381609 },
    { photo: require('@/assets/species-more/white-winged-widowbird-3.webp'), by: "Rosario Douglas", photoId: 486964953 },
  ],
  'village-weaver': [
    { photo: require('@/assets/species-more/village-weaver-2.webp'), by: "Sunny Zhang 张迎新", photoId: 449707662 },
    { photo: require('@/assets/species-more/village-weaver-3.webp'), by: "marsyd", photoId: 399395335 },
  ],
  'lesser-masked-weaver': [
    { photo: require('@/assets/species-more/lesser-masked-weaver-2.webp'), by: "Justin Ponder", photoId: 175605492 },
    { photo: require('@/assets/species-more/lesser-masked-weaver-3.webp'), by: "Bob", photoId: 423345018 },
  ],
  'spectacled-weaver': [
    { photo: require('@/assets/species-more/spectacled-weaver-2.webp'), by: "Alan Manson", photoId: 333579371 },
    { photo: require('@/assets/species-more/spectacled-weaver-3.webp'), by: "Justin Ponder", photoId: 175605827 },
  ],
  'red-headed-weaver': [
    { photo: require('@/assets/species-more/red-headed-weaver-2.webp'), by: "Andrew Deacon", photoId: 139333757 },
    { photo: require('@/assets/species-more/red-headed-weaver-3.webp'), by: "Carrie Powers", photoId: 222700496 },
  ],
  'pin-tailed-whydah': [
    { photo: require('@/assets/species-more/pin-tailed-whydah-2.webp'), by: "Andrew Deacon", photoId: 337081793 },
    { photo: require('@/assets/species-more/pin-tailed-whydah-3.webp'), by: "Christiaan Viljoen", photoId: 346203033 },
  ],
  'lion': [
    { photo: require('@/assets/species-more/lion-2.webp'), by: "Andrew Deacon", photoId: 15132596 },
    { photo: require('@/assets/species-more/lion-3.webp'), by: "Andrew Campbell", photoId: 190711486 },
  ],
  'leopard': [
    { photo: require('@/assets/species-more/leopard-2.webp'), by: "Mark Bolnik", photoId: 166075290 },
    { photo: require('@/assets/species-more/leopard-3.webp'), by: "Stefan Wolmarans", photoId: 462116607 },
  ],
  'cheetah': [
    { photo: require('@/assets/species-more/cheetah-2.webp'), by: "Nick Block", photoId: 252141995 },
    { photo: require('@/assets/species-more/cheetah-3.webp'), by: "Alan Manson", photoId: 333744303 },
  ],
  'wild-dog': [
    { photo: require('@/assets/species-more/wild-dog-2.webp'), by: "Justin Ponder", photoId: 175604532 },
    { photo: require('@/assets/species-more/wild-dog-3.webp'), by: "Charlie Barber", photoId: 332556024 },
  ],
  'spotted-hyena': [
    { photo: require('@/assets/species-more/spotted-hyena-2.webp'), by: "Charlie Barber", photoId: 332556015 },
    { photo: require('@/assets/species-more/spotted-hyena-3.webp'), by: "Gonzalo Roget", photoId: 38694146 },
  ],
  'elephant': [
    { photo: require('@/assets/species-more/elephant-2.webp'), by: "relet", photoId: 300072998 },
    { photo: require('@/assets/species-more/elephant-3.webp'), by: "nmoorhatch", photoId: 59665849 },
  ],
  'buffalo': [
    { photo: require('@/assets/species-more/buffalo-2.webp'), by: "Valentin Moser", photoId: 335745075 },
    { photo: require('@/assets/species-more/buffalo-3.webp'), by: "Abby Darrah", photoId: 165424873 },
  ],
  'hippo': [
    { photo: require('@/assets/species-more/hippo-2.webp'), by: "Abby Darrah", photoId: 165423796 },
    { photo: require('@/assets/species-more/hippo-3.webp'), by: "katuchka", photoId: 292394125 },
  ],
  'giraffe': [
    { photo: require('@/assets/species-more/giraffe-2.webp'), by: "desertnaturalist", photoId: 484293490 },
    { photo: require('@/assets/species-more/giraffe-3.webp'), by: "Todd Boland", photoId: 114287050 },
  ],
  'zebra': [
    { photo: require('@/assets/species-more/zebra-2.webp'), by: "Rafael Tosi", photoId: 29335497 },
    { photo: require('@/assets/species-more/zebra-3.webp'), by: "Rosario Douglas", photoId: 341998027 },
  ],
  'blue-wildebeest': [
    { photo: require('@/assets/species-more/blue-wildebeest-2.webp'), by: "Sevin Dee", photoId: 444190346 },
    { photo: require('@/assets/species-more/blue-wildebeest-3.webp'), by: "Mario Bassini", photoId: 242015892 },
  ],
  'kudu': [
    { photo: require('@/assets/species-more/kudu-2.webp'), by: "Scott Loarie", photoId: 25886 },
    { photo: require('@/assets/species-more/kudu-3.webp'), by: "Rosario Douglas", photoId: 312972316 },
  ],
  'waterbuck': [
    { photo: require('@/assets/species-more/waterbuck-2.webp'), by: "Juvia Heuchert", photoId: 213846180 },
    { photo: require('@/assets/species-more/waterbuck-3.webp'), by: "Rosario Douglas", photoId: 492109038 },
  ],
  'nyala': [
    { photo: require('@/assets/species-more/nyala-2.webp'), by: "Rosario Douglas", photoId: 492104940 },
    { photo: require('@/assets/species-more/nyala-3.webp'), by: "Ken Kneidel", photoId: 112934946 },
  ],
  'impala': [
    { photo: require('@/assets/species-more/impala-2.webp'), by: "Rosario Douglas", photoId: 490791454 },
    { photo: require('@/assets/species-more/impala-3.webp'), by: "Rafael Tosi", photoId: 31205719 },
  ],
  'bushbuck': [
    { photo: require('@/assets/species-more/bushbuck-2.webp'), by: "Martjie Fia Fourie", photoId: 513528474 },
    { photo: require('@/assets/species-more/bushbuck-3.webp'), by: "corlened", photoId: 327822318 },
  ],
  'steenbok': [
    { photo: require('@/assets/species-more/steenbok-2.webp'), by: "Charlie Barber", photoId: 332573962 },
    { photo: require('@/assets/species-more/steenbok-3.webp'), by: "Alan Manson", photoId: 447221797 },
  ],
  'klipspringer': [
    { photo: require('@/assets/species-more/klipspringer-2.webp'), by: "lallen", photoId: 66562876 },
    { photo: require('@/assets/species-more/klipspringer-3.webp'), by: "Justin Philbois", photoId: 177923043 },
  ],
  'sable': [
    { photo: require('@/assets/species-more/sable-2.webp'), by: "Erwin Sieben", photoId: 510330347 },
    { photo: require('@/assets/species-more/sable-3.webp'), by: "Martyn Drabik-Hamshare", photoId: 320643171 },
  ],
  'tsessebe': [
    { photo: require('@/assets/species-more/tsessebe-2.webp'), by: "Mark Bolnik", photoId: 165952723 },
    { photo: require('@/assets/species-more/tsessebe-3.webp'), by: "Justin Ponder", photoId: 70673638 },
  ],
  'warthog': [
    { photo: require('@/assets/species-more/warthog-2.webp'), by: "Rosario Douglas", photoId: 492104517 },
    { photo: require('@/assets/species-more/warthog-3.webp'), by: "Justin Ponder", photoId: 123401565 },
  ],
  'chacma-baboon': [
    { photo: require('@/assets/species-more/chacma-baboon-2.webp'), by: "Kyle Van Houtan", photoId: 220061281 },
    { photo: require('@/assets/species-more/chacma-baboon-3.webp'), by: "Devon Bradley", photoId: 13891609 },
  ],
  'vervet-monkey': [
    { photo: require('@/assets/species-more/vervet-monkey-2.webp'), by: "Rosario Douglas", photoId: 490988871 },
    { photo: require('@/assets/species-more/vervet-monkey-3.webp'), by: "nmoorhatch", photoId: 59787149 },
  ],
  'black-backed-jackal': [
    { photo: require('@/assets/species-more/black-backed-jackal-2.webp'), by: "agujaceratops", photoId: 230692851 },
    { photo: require('@/assets/species-more/black-backed-jackal-3.webp'), by: "Karen Eichholz", photoId: 344974171 },
  ],
  'dwarf-mongoose': [
    { photo: require('@/assets/species-more/dwarf-mongoose-2.webp'), by: "Andrew Deacon", photoId: 338201583 },
    { photo: require('@/assets/species-more/dwarf-mongoose-3.webp'), by: "Justin Philbois", photoId: 106654051 },
  ],
  'banded-mongoose': [
    { photo: require('@/assets/species-more/banded-mongoose-2.webp'), by: "Robin Fokker", photoId: 487879169 },
    { photo: require('@/assets/species-more/banded-mongoose-3.webp'), by: "Rafael Tosi", photoId: 31205726 },
  ],
  'honey-badger': [
    { photo: require('@/assets/species-more/honey-badger-2.webp'), by: "Tim Kirsten", photoId: 282824218 },
    { photo: require('@/assets/species-more/honey-badger-3.webp'), by: "Andrew Deacon", photoId: 15889694 },
  ],
  'genet': [
    { photo: require('@/assets/species-more/genet-2.webp'), by: "Tom Heijnen", photoId: 60150167 },
    { photo: require('@/assets/species-more/genet-3.webp'), by: "Justin Ponder", photoId: 175181839 },
  ],
  'african-wild-cat': [
    { photo: require('@/assets/species-more/african-wild-cat-2.webp'), by: "Andrew Deacon", photoId: 15920631 },
    { photo: require('@/assets/species-more/african-wild-cat-3.webp'), by: "Justin Ponder", photoId: 270414378 },
  ],
  'tree-squirrel': [
    { photo: require('@/assets/species-more/tree-squirrel-2.webp'), by: "Mark Bolnik", photoId: 165916366 },
    { photo: require('@/assets/species-more/tree-squirrel-3.webp'), by: "Christiaan Viljoen", photoId: 342374292 },
  ],
  'common-duiker': [
    { photo: require('@/assets/species-more/common-duiker-2.webp'), by: "agujaceratops", photoId: 230669697 },
    { photo: require('@/assets/species-more/common-duiker-3.webp'), by: "Bud Lensing", photoId: 432440981 },
  ],
};
