export type Profile = {
  id: string;
  username: string;
  rank_points: number;
  xp: number;
  wins: number;
  battles: number;
  is_public: boolean;
  showcase: number[];
  theme: string | null;
  frame: string | null;
  badge: string | null;
  chests_available?: number;
};
