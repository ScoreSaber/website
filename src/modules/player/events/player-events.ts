export const PLAYER_EVENT_DISMISSED_COOKIE = 'ss_event_dismissed_';

export type PlayerEvent = {
   title: string;
   accountId: string;
   goalRank: number;
   endsAt: string;
   members: { name: string; playerId: string }[];
};

export const PLAYER_EVENTS: PlayerEvent[] = [
   {
      title: "Manchester New Year's meetup",
      accountId: '76561198873787218',
      goalRank: 50,
      endsAt: '2027-01-06T00:00:00Z',
      members: [
         { name: 'Matty', playerId: '76561198988695829' },
         { name: 'Mayple', playerId: '76561198265369367' },
         { name: 'Tranch', playerId: '76561198313983208' },
         { name: 'VoltageO', playerId: '76561199157065937' },
         { name: 'Thinking', playerId: '76561199081029968' },
         { name: 'fzr', playerId: '76561199115172391' },
         { name: 'Crusader', playerId: '76561198167372371' },
         { name: 'Tseska', playerId: '76561198362923485' },
         { name: 'Tanhis', playerId: '76561198993934070' },
         { name: 'Rex', playerId: '76561198797524994' },
         { name: 'Mabe', playerId: '76561198843522732' }
      ]
   }
];
