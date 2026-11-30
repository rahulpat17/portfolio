import { renderToString } from 'react-dom/server';
import { QuickView } from '../ui/QuickView';

export function render() {
  return renderToString(<QuickView />);
}
