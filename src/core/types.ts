export type PartyId = "aave" | "babylon" | "coredao";

export interface SourceItem {
  id: string;
  title: string;
  url: string;
  publishedAt: string;
  summary: string;
}

export interface RadarItem extends SourceItem {
  party: PartyId;
  source: string;
}

export interface SourceAdapter {
  readonly name: string;
  fetchLatest(): Promise<SourceItem[]>;
}

export interface PartyConfig {
  party: PartyId;
  sources: SourceAdapter[];
}

export interface Notifier {
  send(item: RadarItem): Promise<void>;
}
