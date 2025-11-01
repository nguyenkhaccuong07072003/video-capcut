import { app } from 'electron'
import path from "path";
import { is } from '@electron-toolkit/utils'

export const DIST_ELECTRON = path.join(__dirname, "..");
export const DIST = path.join(DIST_ELECTRON, "../dist");

export const PUBLIC =
  process.env.NODE_ENV === "development" ? path.join(DIST, "../public") : DIST + "/public";

export const APP_ICON_PATH = path.join(PUBLIC, "logo.ico");

export const PROJECT_PATH = is.dev ? app.getAppPath() : process.resourcesPath;
