type Kid = Node | string | null | undefined;
export type Kids = Kid | readonly Kid[];

export interface Props {
  class?: string;
  style?: Record<string, string | number>;
  onclick?: (e: MouseEvent) => void;
  onkeydown?: (e: KeyboardEvent) => void;
  onsubmit?: (e: SubmitEvent) => void;
  onload?: (e: Event) => void;
  [attribute: string]: unknown;
}

export interface ChoiceOptions<T> {
  label?: (choice: T) => string;
  isRight: (choice: T) => boolean;
  onRight: () => void;
  rightLine: (choice: T) => string;
  wrongLine?: (choice: T) => string;
  cols?: number;
}

export interface MapOptions {
  onTap?: (code: string) => void;
  ring?: string | null;
  mark?: (code: string) => string;
  label?: (code: string) => string;
}

/** Shared helpers app.js hands to the games that live in their own modules. */
export interface Kit {
  h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props, ...kids: Kids[]): HTMLElementTagNameMap[K];
  svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs?: Props | { style?: string }, ...kids: Kids[]): SVGElementTagNameMap[K];
  screen(title: string, ...kids: Kids[]): void;
  say(text: string): void;
  speak(text: string): void;
  celebrate(extra?: string, from?: Element | null, party?: boolean): void;
  boop(): void;
  tone(freqs: number[], type?: OscillatorType, step?: number): void;
  confetti(count?: number): void;
  stateMap(paint: (code: string) => string | null, options?: MapOptions): HTMLElement;
  strip(kids: Kids, cls?: string): HTMLElement;
  sayButton(text: string): HTMLElement;
  brandText(color: string): { color: string };
  COLORS: string[];
  store: {
    get<T>(key: string, fallback: T): T;
    set(key: string, value: unknown): void;
  };
  choiceButtons<T>(choices: readonly T[], options: ChoiceOptions<T>): HTMLElement;
  streakLine(): HTMLElement;
  nextButton(fn: () => void): HTMLElement;
  audio(): AudioContext;
}
export type KeyShopKit = Pick<Kit, "h" | "screen" | "say" | "speak" | "celebrate" | "store" | "audio">;
