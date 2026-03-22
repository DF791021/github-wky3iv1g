import { useApp } from '../context/AppContext';
import SectionNav from './SectionNav';
import LookupSection from './sections/LookupSection';
import BusinessSection from './sections/BusinessSection';
import AddressSection from './sections/AddressSection';
import CoverageSection from './sections/CoverageSection';
import OperationsSection from './sections/OperationsSection';
import VehiclesSection from './sections/VehiclesSection';
import TrailersSection from './sections/TrailersSection';
import DriversSection from './sections/DriversSection';
import CommoditiesSection from './sections/CommoditiesSection';
import LossSection from './sections/LossSection';
import SubmitSection from './sections/SubmitSection';

const WORKFLOW_STEPS = [
  { id: 'lookup', Component: LookupSection },
  { id: 'business', Component: BusinessSection },
  { id: 'address', Component: AddressSection },
  { id: 'coverage', Component: CoverageSection },
  { id: 'operations', Component: OperationsSection },
  { id: 'vehicles', Component: VehiclesSection },
  { id: 'trailers', Component: TrailersSection },
  { id: 'drivers', Component: DriversSection },
  { id: 'commodities', Component: CommoditiesSection },
  { id: 'loss', Component: LossSection },
  { id: 'submit', Component: SubmitSection },
];

export default function Workflow() {
  const { draft } = useApp();

  if (!draft) {
    return (
      <div className="gl-workflow-loading">
        <div className="gl-workflow-loading-spinner" />
        <span>Loading draft...</span>
        <style>{`
          .gl-workflow-loading {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 12px;
            padding: 3rem 1rem;
            color: var(--gray-500);
            font-size: 0.875rem;
            font-weight: 500;
          }
          .gl-workflow-loading-spinner {
            width: 24px;
            height: 24px;
            border: 2.5px solid var(--gray-200);
            border-top-color: var(--brand-green);
            border-radius: 50%;
            animation: wfSpin 0.7s linear infinite;
          }
          @keyframes wfSpin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="gl-workflow">
      {WORKFLOW_STEPS.map(({ id, Component }, idx) => (
        <div
          key={id}
          className="gl-workflow-step"
          style={{ animationDelay: `${idx * 60}ms` }}
        >
          <Component />
          <SectionNav sectionId={id} />
        </div>
      ))}

      <style>{`
        .gl-workflow {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }
        .gl-workflow-step {
          animation: wfStepIn 300ms ease both;
        }
        @keyframes wfStepIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
