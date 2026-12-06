import { ErrorBoundary } from '../ErrorBoundary';
import BreedListScreen from '../screens/BreedListScreen';

export default function Index() {
  return <ErrorBoundary feature="the breed catalogue"><BreedListScreen /></ErrorBoundary>;
}
