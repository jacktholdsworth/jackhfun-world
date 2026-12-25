import './threejs-override.js'
import { Game } from './Game/Game.js'
import consoleLog from './data/consoleLog.js'

if(import.meta.env.VITE_LOG)
    console.log(
        ...consoleLog
    )

function showGraphicsError(error) {
    console.error('Jack world graphics error', error)
    document.documentElement.dataset.jackWorldState = 'error'
    document.getElementById('jack-error').hidden = false
}
window.addEventListener('jack-graphics-error', event => showGraphicsError(event.detail))
const game = new Game()
if(import.meta.env.VITE_GAME_PUBLIC) window.game = game
game.ready.catch(showGraphicsError)
