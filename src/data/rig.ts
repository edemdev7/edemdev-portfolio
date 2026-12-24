/**
 * The character, cut into layers that can move. Boxes are [left, top, width, height] in % of the full figure, so every
 * layer falls back exactly into place. These files were cut together from one drawing: replace them as a set.
 */
export type Box = [number, number, number, number];

type Rig = {
  body: string; backlit: string; warm: string; cool: string; lashes: string; shut: string; face: Box;
  head: { src: string; box: Box };
  /** The jaw without its painted light. `top` and `height` are shares of the head box. */
  jaw: { src: string; top: number; height: number };
  /** `clip` is the opening of the eye; `iris` is placed inside it. */
  eyes: { src: string; box: Box; clip: string; iris: Box }[];
  /**
   * Relief of the head, measured on the original photo: nx × ny heights, one byte each, from `min` to `max` (in head
   * widths). `axis` is the point the head turns around, as a share of the head box.
   */
  relief: { nx: number; ny: number; min: number; max: number; axis: [number, number]; data: string };
};

export const rig: Rig = {
  body: "/character/rig/body.webp",
  backlit: "/character/rig/backlit.webp",
  warm: "/character/rig/warm.webp",
  cool: "/character/rig/cool.webp",
  lashes: "/character/rig/lashes.webp",
  shut: "/character/rig/shut.webp",
  face: [40.125, 21.855, 18.938, 6.291],
  head: { src: "/character/rig/head.webp", box: [33.562, 0.0, 32.062, 47.341] },
  jaw: { src: "/character/rig/jaw.webp", top: 0.6548, height: 0.274 },
  eyes: [
    { src: "/character/rig/iris0.webp", box: [41.844, 24.294, 4.732, 1.57], clip: "polygon(0.0% 55.9%,5.4% 43.6%,11.8% 31.0%,23.0% 13.3%,41.0% 0.0%,59.3% 0.5%,78.7% 16.0%,93.4% 42.9%,100.0% 63.2%,93.3% 71.2%,80.8% 79.7%,62.9% 93.4%,44.2% 100.0%,26.4% 94.2%,14.9% 83.6%,7.2% 72.4%)", iris: [17.83, -35.62, 52.83, 165.24] },
    { src: "/character/rig/iris1.webp", box: [52.491, 24.184, 4.83, 1.644], clip: "polygon(100.0% 46.5%,94.3% 33.9%,87.6% 21.7%,76.0% 6.8%,57.7% 0.0%,39.7% 7.5%,20.8% 29.2%,6.6% 58.4%,0.0% 78.3%,6.7% 85.4%,19.2% 90.3%,37.4% 98.3%,55.9% 100.0%,73.7% 92.1%,85.2% 78.7%,93.1% 66.0%)", iris: [29.96, -39.09, 51.76, 161.7] },
  ],
  relief: {
    nx: 33, ny: 45, min: -0.01949, max: 0.60087, axis: [0.5003, 0.6178],
    data: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAICAQECAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgQGCBESDxARDAgHBAEBAAAAAAAAAAAAAAAAAAAAAAAEFCIrMjo8Ojw9OjUvHw8NBAAAAAAAAAAAAAAAAAAAAQYYPVNbX2FhYWNkY2JeTTktGAcBAAAAAAAAAAAAAAABCSM/XW1zdnh5ent7e3p2bF5SPyQMAgAAAAAAAAAAAAEJIkRidHt+goWHiYmJiIaEfnhxYkYlDQMAAAAAAAAAAQgdPFx2g4eKjZGUlZaVlJKPjImEd14/IQ0CAAAAAAABBhcyUG2CjZGUmJyfoKGgn5yZlpKOg25SNBoGAQAAAAADESdCX3iKk5icoKWnqampp6WhnJiTinheQSYPAwAAAAELHTROZ32Nl52ipqqtrq6uraqmoZyWjHxlSjAaCgEAAAMTJz1VbH+OmaClqq6wsbKxsK2ppJ6XjHxoUDgjEAMAAQcYLUNZboGPmqKorbCys7SzsrCsp6CYjH1pUz0oFQUBAwscMEZbcIKRnKSqr7O1tra2tbOvqaKZjn5qVUArGQkCBA4fMkhec4aVoKius7e5urq6ubezraeekYFtV0EtGwwDBA8fM0lheIybpq60uLu9vr+/vry4s62lmIdwWUEsGwwDBA0dMUlkfpOirLS6vsHDw8TEw8G+urSsoI92W0ErGQwEAwoZL0pphpuosbi+wcTGx8fHxsTBvbixqJh+XkAoFwsEAggVK0pujaCrsre7vsLGyMjHxcG9ubWxqp2FYT4jEwkDAQUQJklxj6Cora+xs7jAxcbEvreysK6rpp2IYzseDwcEAQUOI0dxjZuhpaipqKy2wsXAtKypqqmln5eGZTkbDAcFAgcPJEpxh5KYn6SlpKWxw8rBr6amp6Wfl4+CZjwZCgcGBAgNIk1wgoyVnaOlpae2zdXKs6empqSflo2BaT0VBwcHBQgLHk5zhI6Yn6SnqrHE2eHYwrGqqKahmpGFbTwTBgYHBAcMI1J4ipWdo6ersLzS5u7m0byxramloJiNc0MXBwYHAQEGHFB7kpyjqa2xuMni9Pn04ci5s6+rpp+SbzUOAwUFAAACEUZ7l6KorrO3wtnu/P/87tnDuLSwqqOWcjcLAQEBAAABEEl+maSrsbW5x93s+Pz47NzGurezraWVbzUIAAAAAAAACTl2l6Stsra5xM/Z5Ork2M/DurezraSSZygFAAAAAAAACDl0k6KrsbW7wsrR1tjX0svDu7ayq6GPZyoFAAAAAAAABjBrj5+or7W8xc3T19jY1c/GvbWvqJ6JVxsDAAAAAAAABCFgiZulrLK6xMvR1dbW087Fu7KspJiBUBQCAAAAAAAAAhVTfJOfpqyyu8PJzc/Py8W8sqymno9xQA4BAAAAAAAAAQw7bouaoqixvcTJzc7OzMe+sqmimYZhKQYAAAAAAAAAAAYrYIKVn6ewu8XLz9DQzca8sKeeknlOFQIAAAAAAAAAAAIVR3GLmqSut8DHysvLx8C3rqSYhmU3CgEAAAAAAAAAAAEJMFx9k6Gstb3CxcXFwr22rKCQdlElBQAAAAAAAAAAAAADFkNsh5uqtbzCxMXFwr21qpmCYzoSAgAAAAAAAAAAAAABChtPdpCks73CxcbGw72zo4xvSBgFAQAAAAAAAAAAAAAAAwweVXSWq7i/wsPDv7iqlXpSHQsCAAAAAAAAAAAAAAAAAQkNFyhwmaqzt7i3sqmXd1gfDQkBAAAAAAAAAAAAAAAAAAQKCw4nboaOk5SSjYRsKBcNCgMAAAAAAAAAAAAAAAAAAAIKCwsQKjI1NjY2NDEpEAsLCgIAAAAAAAAA",
  },
};
