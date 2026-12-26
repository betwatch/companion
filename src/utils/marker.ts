import { version } from '../../package.json';
import { supportedHostnames } from '../adapters/registry';
import { trustedOrigin } from './intent';

export const markerId = 'betwatch-companion-next';
export const markerReadyEvent = 'betwatch:companion-next-ready';
export const protocol = '1';

export function installMarker(root: ParentNode = document): HTMLElement | null {
  const ownerDocument = root instanceof Document ? root : root.ownerDocument;
  if (ownerDocument == null) return null;

  const documentRoot = ownerDocument.documentElement;
  if (documentRoot == null) return null;

  const marker = ownerDocument.getElementById(markerId) ?? ownerDocument.createElement('div');
  marker.id = markerId;
  marker.hidden = true;
  marker.dataset.protocol = protocol;
  // Betwatch compares this with the latest release and tells the user when to update.
  marker.dataset.version = version;
  if (trustedOrigin(location.origin)) marker.dataset.autoConfirm = '1';
  marker.dataset.supportedHostnames = JSON.stringify(supportedHostnames);

  if (!marker.isConnected) documentRoot.append(marker);
  ownerDocument.dispatchEvent(new Event(markerReadyEvent));
  return marker;
}
