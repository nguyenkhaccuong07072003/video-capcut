import generateUUID from '../capcut-export/generateUUID.js' // Sửa đường dẫn import
import validationData from './validationData.js'
import changeTimeMarksMain from './changeTimeMarks.js'
import { changeTrackId } from './changeTrack.js'
import {
  changeAudios,
  changeBeats,
  changeCanvases,
  changeCommonMask,
  changeEffects,
  changeHsl,
  changeLoudnesses,
  changeMaterialsAnimations,
  changePlaceholdersInfo,
  changeSoundChannelMappings,
  changeSpeeds,
  changeTexts,
  changeTimeMarks,
  changeTransitions,
  changeVideoEffects,
  changeVideos,
  changeVocalSeparation
} from './changeMaterials.js'

/**
 * Transforms a CapCut template JSON object based on new media.
 * This is a pure function that does not perform file I/O.
 * @param {object} data - The original template JSON object.
 * @param {string[]} absolutePaths - Array of absolute paths for the new media.
 * @param {string[]} nameImages - Array of names for the new media.
 * @param {string} folderName - The name of the template folder.
 * @param {string} templatePathDefault - The default path to the templates directory.
 * @returns {object} The transformed JSON object.
 */
export default function transformTemplateJson(
  data,
  absolutePaths,
  nameImages,
  folderName,
  templatePathDefault
) {
  // Chắc chắn rằng data là một object hợp lệ
  let mutableData = JSON.parse(JSON.stringify(data));

  validationData(mutableData, absolutePaths, nameImages)

  changeAudios(mutableData, folderName, templatePathDefault)
  changeBeats(mutableData)
  changeCanvases(mutableData)
  changeCommonMask(mutableData)
  changeEffects(mutableData)
  changeHsl(mutableData)
  changeLoudnesses(mutableData)
  changeMaterialsAnimations(mutableData)
  changePlaceholdersInfo(mutableData)
  changeSoundChannelMappings(mutableData)
  changeSpeeds(mutableData)
  changeTexts(mutableData)
  changeTimeMarks(mutableData)
  changeTransitions(mutableData)
  changeVideoEffects(mutableData)
  changeVideos(mutableData, nameImages, absolutePaths)
  changeVocalSeparation(mutableData)

  changeTimeMarksMain(mutableData)
  changeTrackId(mutableData)
  mutableData.id = generateUUID()

  return mutableData
}