/** Sent by the console on the Skills page, heard by the camera of its scene. */
export const TURN = "edemdev:turn";
export type Turn = { /** Where to look, 0 (left) to 1 (right). */ at: number; /** Group of windows that answers. */ light: number };
