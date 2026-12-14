// Subpackage "music" (see game.json): only the background loop lives here, so the main package that
// every cold start must download stays small. game.js loads it with wx.loadSubpackage after the first frame.
