import { Player, Team } from './types'

let _pid = 0
function pid() { return `p${++_pid}` }

function player(
  name: string, shortName: string, teamCode: string,
  pos: Player['position'],
  pac: number, sho: number, dri: number, pas: number, phy: number,
  star: boolean, special: string, specialDesc: string
): Player {
  return {
    id: pid(), name, shortName, teamCode, position: pos,
    pace: pac, shooting: sho, dribbling: dri, passing: pas, physical: phy,
    overall: Math.round((pac + sho + dri + pas + phy) / 5),
    isStar: star, specialMove: special, specialDesc,
  }
}

// ─── TEAMS ───────────────────────────────────────────────────────

export const TEAMS: Team[] = [
  {
    code: 'BRA', name: 'BRAZIL', flag: '🇧🇷',
    primaryColor: '#FFDF00', secondaryColor: '#009C3B',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Vinícius Júnior',  'VINÍCIUS JR.',   'BRA', 'FWD', 97, 88, 97, 80, 82, true,  'Elastico Sprint',   'Explodes with a burst of elastic speed — impossible to track.'),
      player('Rodrygo Goes',     'RODRYGO',         'BRA', 'FWD', 89, 84, 88, 79, 75, false, 'Ghost Run',         'Ghosting movements to find pockets of space.'),
      player('Raphinha',         'RAPHINHA',        'BRA', 'FWD', 88, 83, 85, 78, 76, false, 'Cut Inside',        'Cuts inside from the wing with deadly precision.'),
      player('Endrick',          'ENDRICK',         'BRA', 'FWD', 85, 88, 82, 72, 86, true,  'Predator Finish',   'Clinical in front of goal — ice in his veins.'),
      player('Lucas Paquetá',    'PAQUETÁ',         'BRA', 'MID', 78, 78, 84, 88, 80, false, 'Through Ball Vision','Unlocks defenses with a single pass.'),
    ],
  },
  {
    code: 'ARG', name: 'ARGENTINA', flag: '🇦🇷',
    primaryColor: '#74ACDF', secondaryColor: '#FFFFFF',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Lionel Messi',     'MESSI',           'ARG', 'FWD', 81, 95, 99, 97, 75, true,  'Low Dribble Burst', 'Accelerates with the ball in micro-touches — untouchable.'),
      player('Lautaro Martínez', 'LAUTARO',         'ARG', 'FWD', 82, 91, 82, 77, 87, true,  'Penalty Box Prowl', 'Instinctive movement inside the box every time.'),
      player('Julián Álvarez',   'J. ÁLVAREZ',      'ARG', 'FWD', 85, 83, 82, 78, 84, false, 'Work Rate Press',   'Never stops running. Wins the ball through sheer effort.'),
      player('Rodrigo De Paul',  'DE PAUL',         'ARG', 'MID', 79, 74, 82, 89, 87, false, 'Engine Drive',      'Motor in midfield — drives the team forward.'),
      player('Alexis Mac Allister','MAC ALLISTER',  'ARG', 'MID', 76, 76, 80, 88, 82, false, 'Set Piece Delivery','Dead ball specialist. Curls it to perfection.'),
    ],
  },
  {
    code: 'FRA', name: 'FRANCE', flag: '🇫🇷',
    primaryColor: '#002395', secondaryColor: '#FFFFFF',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Kylian Mbappé',    'MBAPPÉ',          'FRA', 'FWD', 99, 90, 92, 80, 83, true,  'Rocket Burst',      'Pure speed — nobody on earth catches him.'),
      player('Antoine Griezmann','GRIEZMANN',       'FRA', 'FWD', 83, 88, 85, 86, 80, true,  'False 9 Ghost',     'Drops deep then reappears in space. Lethal.'),
      player('Ousmane Dembélé',  'DEMBÉLÉ',         'FRA', 'FWD', 92, 79, 88, 76, 72, false, 'Stepovers Overload','Seven stepovers before the cross.'),
      player('Aurélien Tchouaméni','TCHOUAMÉNI',    'FRA', 'MID', 78, 72, 78, 83, 89, false, 'Break Up Play',     'Reads the game. Intercepts before the danger forms.'),
      player('Bradley Barcola',  'BARCOLA',         'FRA', 'FWD', 91, 78, 84, 74, 73, false, 'Speed Burst',       'Lightning-fast off the mark on the left flank.'),
    ],
  },
  {
    code: 'ENG', name: 'ENGLAND', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    primaryColor: '#FFFFFF', secondaryColor: '#CC0000',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Jude Bellingham',  'BELLINGHAM',      'ENG', 'MID', 82, 84, 86, 84, 85, true,  'Box-to-Box Surge',  'Arrives late from deep — impossible to track.'),
      player('Harry Kane',       'KANE',            'ENG', 'FWD', 74, 95, 78, 83, 83, true,  'Hold-up Flick',     'Chest, flick, turn — he never needs a second touch.'),
      player('Bukayo Saka',      'SAKA',            'ENG', 'FWD', 88, 82, 86, 80, 72, false, 'Step-over Cut',     'Drops the shoulder, cuts inside, and fires low.'),
      player('Phil Foden',       'FODEN',           'ENG', 'MID', 85, 81, 88, 82, 70, false, 'Quick Feet',        'First touch and turn in tight spaces — elite.'),
      player('Cole Palmer',      'PALMER',          'ENG', 'MID', 80, 86, 84, 82, 72, false, 'Slow Then Explode', 'Looks casual. Then he\'s already past you.'),
    ],
  },
  {
    code: 'GER', name: 'GERMANY', flag: '🇩🇪',
    primaryColor: '#FFFFFF', secondaryColor: '#000000',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Florian Wirtz',    'WIRTZ',           'GER', 'MID', 84, 83, 90, 87, 74, true,  'Magic in Tight Spaces','Receives, turns, shoots. All in one movement.'),
      player('Jamal Musiala',    'MUSIALA',         'GER', 'MID', 86, 82, 89, 84, 74, true,  'Jinking Dribble',   'Unique body movement makes him impossible to read.'),
      player('Kai Havertz',      'HAVERTZ',         'GER', 'FWD', 80, 83, 81, 80, 80, false, 'Penalty Box Move',  'Intelligent movement. Always in the right position.'),
      player('Leroy Sané',       'SANÉ',            'GER', 'FWD', 90, 79, 84, 76, 75, false, 'Wide Run',          'Pacy winger who stretches defenses wide.'),
      player('Thomas Müller',    'MÜLLER',          'GER', 'FWD', 74, 78, 76, 88, 77, false, 'Raumdeuter',        'Finds space that doesn\'t exist. His gift.'),
    ],
  },
  {
    code: 'ESP', name: 'SPAIN', flag: '🇪🇸',
    primaryColor: '#CC0000', secondaryColor: '#FFCC00',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Lamine Yamal',     'YAMAL',           'ESP', 'FWD', 91, 83, 92, 82, 65, true,  'Golden Left Foot',  'Cuts inside from the right and curls it in perfect.'),
      player('Pedri',            'PEDRI',           'ESP', 'MID', 79, 76, 88, 91, 72, true,  'Tiki Control',      'Ball glued to his feet. Spins through any pressure.'),
      player('Álvaro Morata',    'MORATA',          'ESP', 'FWD', 81, 83, 78, 78, 81, false, 'Movement Run',      'Constant diagonal runs open space for teammates.'),
      player('Gavi',             'GAVI',            'ESP', 'MID', 82, 73, 82, 86, 80, false, 'Ball Magnet',       'Wins every second ball through aggression.'),
      player('Nico Williams',    'N. WILLIAMS',     'ESP', 'FWD', 90, 80, 88, 74, 72, false, 'Raw Pace',          'Direct. Fast. Dangerous every time he runs.'),
    ],
  },
  {
    code: 'POR', name: 'PORTUGAL', flag: '🇵🇹',
    primaryColor: '#006600', secondaryColor: '#CC0000',
    socksColor: '#009900', bootColor: '#1a1a1a',
    players: [
      player('Cristiano Ronaldo','C. RONALDO',      'POR', 'FWD', 79, 95, 84, 80, 84, true,  'Knuckleball CR7',  'Free-kick so powerful the net moves before the ball.'),
      player('Bruno Fernandes',  'B. FERNANDES',    'POR', 'MID', 78, 86, 83, 92, 77, true,  'Long Shot Threat',  'Always looking for the top corner from distance.'),
      player('Rafael Leão',      'LEÃO',            'POR', 'FWD', 92, 82, 88, 75, 76, false, 'Speed on Left',     'Top-gear pace on the left — 0 to 100 in two steps.'),
      player('Bernardo Silva',   'B. SILVA',        'POR', 'MID', 82, 78, 85, 86, 76, false, 'Compact Dribble',   'Keeps it tight in tight areas. Wriggles free.'),
      player('João Félix',       'J. FÉLIX',        'POR', 'FWD', 83, 81, 85, 78, 74, false, 'Trivela',           'Outside-of-the-foot shot — a signature weapon.'),
    ],
  },
  {
    code: 'NED', name: 'NETHERLANDS', flag: '🇳🇱',
    primaryColor: '#FF6600', secondaryColor: '#FFFFFF',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Cody Gakpo',       'GAKPO',           'NED', 'FWD', 86, 83, 82, 78, 78, true,  'Left Foot Finish',  'Efficient and cool in front of goal. Never panics.'),
      player('Memphis Depay',    'DEPAY',           'NED', 'FWD', 83, 84, 84, 77, 78, true,  'Dipping Strike',    'Power shot that dips at the last second.'),
      player('Xavi Simons',      'X. SIMONS',       'NED', 'MID', 82, 79, 84, 80, 70, false, 'Through the Lines','Finds gaps in compact midfields.'),
      player('Steven Bergwijn',  'BERGWIJN',        'NED', 'FWD', 87, 76, 82, 73, 73, false, 'Pace Winger',       'Rapid direct winger. Gives defenders nightmares.'),
      player('Tijjani Reijnders','REIJNDERS',       'NED', 'MID', 78, 77, 80, 83, 79, false, 'Dynamic Runner',    'Arrives late into the box consistently.'),
    ],
  },
  {
    code: 'MAR', name: 'MOROCCO', flag: '🇲🇦',
    primaryColor: '#CC0000', secondaryColor: '#006600',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Achraf Hakimi',    'HAKIMI',          'MAR', 'DEF', 95, 74, 84, 79, 78, true,  'Overlap Run',       'Arrives at pace from full-back. Lethal in space.'),
      player('Hakim Ziyech',     'ZIYECH',          'MAR', 'FWD', 82, 83, 86, 82, 73, true,  'Dead Ball Master',  'Left foot from set pieces — pure artistry.'),
      player('Youssef En-Nesyri','EN-NESYRI',       'MAR', 'FWD', 83, 84, 77, 73, 83, false, 'Aerial Power',      'Towers above defenders and directs headers precisely.'),
      player('Azzedine Ounahi',  'OUNAHI',          'MAR', 'MID', 80, 72, 80, 83, 79, false, 'Box-to-Box',        'Breaks the lines and creates second-chance attacks.'),
      player('Sofiane Boufal',   'BOUFAL',          'MAR', 'FWD', 84, 76, 86, 75, 72, false, 'Spin Dribble',      'Spins in tight spaces to create the shot.'),
    ],
  },
  {
    code: 'JPN', name: 'JAPAN', flag: '🇯🇵',
    primaryColor: '#000080', secondaryColor: '#FFFFFF',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Takefusa Kubo',    'KUBO',            'JPN', 'FWD', 83, 79, 88, 80, 72, true,  'Fake Then Shoot',   'Feints the shot, feints again, then shoots for real.'),
      player('Kaoru Mitoma',     'MITOMA',          'JPN', 'FWD', 90, 77, 87, 74, 73, true,  'Sprint & Low Cross','Explosive winger who gets low crosses in perfectly.'),
      player('Wataru Endo',      'ENDO',            'JPN', 'MID', 75, 69, 76, 84, 85, false, 'Pressing Machine',  'Relentless press — never lets the opponent breathe.'),
      player('Ritsu Doan',       'DOAN',            'JPN', 'FWD', 85, 74, 78, 75, 76, false, 'Quick Transition',  'Counter-press leader. Fast from box to box.'),
      player('Junya Ito',        'ITO',             'JPN', 'FWD', 88, 74, 80, 71, 74, false, 'Electric Right Side','Blazing pace on the right flank.'),
    ],
  },
  {
    code: 'USA', name: 'USA', flag: '🇺🇸',
    primaryColor: '#CC0000', secondaryColor: '#000080',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Christian Pulisic','PULISIC',         'USA', 'FWD', 84, 82, 83, 78, 76, true,  'Captain America',   'Takes the ball in the box without hesitation.'),
      player('Giovanni Reyna',   'REYNA',           'USA', 'MID', 80, 77, 84, 82, 71, true,  'Creative Burst',    'Most technically gifted American of his generation.'),
      player('Folarin Balogun',  'BALOGUN',         'USA', 'FWD', 86, 79, 78, 74, 80, false, 'Poacher',           'Sniffs out the chance inside the six-yard box.'),
      player('Weston McKennie',  'MCKENNIE',        'USA', 'MID', 79, 74, 74, 75, 87, false, 'Power Header',      'Arrives with power at the back post.'),
      player('Tim Weah',         'T. WEAH',         'USA', 'FWD', 87, 74, 78, 72, 75, false, 'Flank Speed',       'Son of a king, pace of a racehorse on the right.'),
    ],
  },
  {
    code: 'MEX', name: 'MEXICO', flag: '🇲🇽',
    primaryColor: '#006847', secondaryColor: '#FFFFFF',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('Raúl Jiménez',     'R. JIMÉNEZ',      'MEX', 'FWD', 79, 83, 78, 75, 82, true,  'Clinical Finish',   'Two touches, on target, in the net. Always.'),
      player('Julián Quiñones',  'QUIÑONES',        'MEX', 'FWD', 88, 76, 82, 72, 72, true,  'Explosive Pace',    'Jet-paced winger who bends runs inside defenders.'),
      player('Chucky Lozano',    'LOZANO',          'MEX', 'FWD', 87, 78, 82, 74, 75, false, 'Chucky Spin',       'Quick spin off the shoulder. Always looking to shoot.'),
      player('Edson Álvarez',    'E. ÁLVAREZ',      'MEX', 'MID', 77, 69, 74, 82, 88, false, 'Destroyer',         'Breaks up play. Essential engine.'),
      player('Alexis Vega',      'VEGA',            'MEX', 'MID', 83, 76, 80, 77, 76, false, 'Dribble Drive',     'Takes players on and creates havoc.'),
    ],
  },
  {
    code: 'COL', name: 'COLOMBIA', flag: '🇨🇴',
    primaryColor: '#FFCC00', secondaryColor: '#CC0000',
    socksColor: '#FFFFFF', bootColor: '#1a1a1a',
    players: [
      player('James Rodríguez',  'JAMES',           'COL', 'MID', 76, 85, 84, 93, 73, true,  'Volley King',       'Chest, volley, top corner. The James special.'),
      player('Luis Díaz',        'L. DÍAZ',         'COL', 'FWD', 91, 80, 86, 74, 78, true,  'Pace & Passion',    'Relentless on the left — heart of Colombian attack.'),
      player('Jhon Durán',       'DURÁN',           'COL', 'FWD', 83, 84, 78, 72, 83, false, 'Super Sub Finish',  'Comes on fresh and scores. Every. Single. Time.'),
      player('Juan Cuadrado',    'CUADRADO',        'COL', 'MID', 83, 76, 83, 78, 75, false, 'Cross Machine',     'Delivery from the right that always finds someone.'),
      player('Richard Ríos',     'RÍOS',            'COL', 'MID', 80, 74, 79, 82, 82, false, 'Box-to-Box',        'Energy and quality through the middle.'),
    ],
  },
  {
    code: 'URU', name: 'URUGUAY', flag: '🇺🇾',
    primaryColor: '#74ACDF', secondaryColor: '#000000',
    socksColor: '#000000', bootColor: '#1a1a1a',
    players: [
      player('Federico Valverde','VALVERDE',        'URU', 'MID', 85, 82, 83, 84, 86, true,  'Box-to-Box Bomb',   'Runs box to box at full pace for 90 minutes.'),
      player('Darwin Núñez',     'D. NÚÑEZ',        'URU', 'FWD', 87, 82, 80, 71, 85, true,  'Power Charge',      'Unstoppable when he runs at defenders.'),
      player('Rodrigo Bentancur','BENTANCUR',       'URU', 'MID', 80, 73, 80, 83, 81, false, 'Deep Passing',      'Dictates tempo from deep. Cultured.'),
      player('Facundo Pellistri', 'PELLISTRI',      'URU', 'FWD', 88, 74, 81, 72, 73, false, 'Direct Winger',     'Direct runner who takes on defenders.'),
      player('Maximiliano Araújo','ARAÚJO',         'URU', 'FWD', 85, 75, 79, 74, 76, false, 'Slippery Runner',   'Moves between the lines to receive and shoot.'),
    ],
  },
  {
    code: 'KOR', name: 'SOUTH KOREA', flag: '🇰🇷',
    primaryColor: '#CC0000', secondaryColor: '#000000',
    socksColor: '#CC0000', bootColor: '#1a1a1a',
    players: [
      player('Son Heung-min',    'SON',             'KOR', 'FWD', 88, 87, 87, 80, 79, true,  'Captain Sonny',     'Cuts in from the left and buries it in the far corner.'),
      player('Lee Kang-in',      'LEE KANG-IN',     'KOR', 'FWD', 81, 80, 85, 82, 72, true,  'Creative Flair',    'Technical wizard who unlocks packed defenses.'),
      player('Hwang Hee-chan',   'HH CHAN',         'KOR', 'FWD', 87, 79, 79, 73, 80, false, 'High Pressing',     'Wins the ball high and finishes.'),
      player('Hwang In-beom',    'HI BEOM',         'KOR', 'MID', 79, 75, 78, 82, 81, false, 'Engine',            'Motor of the Korean midfield. Never stops.'),
      player('Jung Woo-young',   'JUNG WOO-YOUNG',  'KOR', 'MID', 76, 67, 74, 80, 85, false, 'Tackle Machine',    'Wins the ball and gives it simply.'),
    ],
  },
  {
    code: 'ITA', name: 'ITALY', flag: '🇮🇹',
    primaryColor: '#003399', secondaryColor: '#FFFFFF',
    socksColor: '#003399', bootColor: '#1a1a1a',
    players: [
      player('Federico Chiesa',  'CHIESA',          'ITA', 'FWD', 87, 81, 83, 74, 79, true,  'Turbo Press',       'Direct running and powerful finishing.'),
      player('Nicolò Barella',   'BARELLA',         'ITA', 'MID', 82, 78, 82, 86, 85, true,  'Dynamic Midfielder','Energetic. Technical. Always available.'),
      player('Lorenzo Pellegrini','PELLEGRINI',     'ITA', 'MID', 78, 79, 80, 84, 77, false, 'Set Piece Specialist','His deliveries are precise.'),
      player('Sandro Tonali',    'TONALI',          'ITA', 'MID', 78, 74, 78, 82, 84, false, 'Old Style Regista', 'Controls the tempo from deep midfield.'),
      player('Matteo Retegui',   'RETEGUI',         'ITA', 'FWD', 80, 82, 76, 74, 80, false, 'Penalty Box Striker','Thrives on crosses in the box.'),
    ],
  },
]

export const TEAMS_MAP: Record<string, Team> = Object.fromEntries(
  TEAMS.map(t => [t.code, t])
)

export function getPlayerById(id: string): Player | undefined {
  for (const team of TEAMS) {
    const p = team.players.find(p => p.id === id)
    if (p) return p
  }
}

export function getTeamByPlayerCode(code: string): Team | undefined {
  return TEAMS.find(t => t.code === code)
}
