import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useI18n } from '../i18n/context';
import { searchCatalog, useCatalog, type Vehicle } from '../lib/catalog';
import { brandName, modelName } from '../lib/format';
import { Icon } from './Icon';
import { ErrorState, Loading } from './ui';
import './VehiclePicker.css';

interface VehiclePickerProps {
  /** the vehicle being changed, marked in the list */
  current?: Vehicle;
  /** the other vehicle of the comparison, left out of the list */
  exclude?: Vehicle;
  onChoose: (vehicle: Vehicle) => void;
  onClose: () => void;
}

/**
 * Search over every brand and model. Mounted only while it is open; the native dialog keeps the
 * focus inside and closes with Escape.
 */
export function VehiclePicker({ current, exclude, onChoose, onClose }: VehiclePickerProps) {
  const { t, fill } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const catalog = useCatalog(true);
  const found = searchCatalog(catalog.brands, query, exclude);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  // closed before it is removed, so the browser gives the focus back to what opened it
  function close() {
    dialog.current?.close();
    onClose();
  }

  // Enter takes the first result
  function submit(event: FormEvent) {
    event.preventDefault();
    const first = found[0];
    if (query.trim() && first) onChoose({ brand: first.brand, model: first.models[0] });
  }

  return (
    <dialog
      ref={dialog}
      className="vehicle-picker"
      aria-label={t.vehicle.search}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      // a click on the backdrop lands on the dialog itself
      onClick={(event) => event.target === event.currentTarget && close()}
    >
      <form className="vehicle-search" onSubmit={submit}>
        <Icon name="search" />
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.vehicle.search}
          aria-label={t.vehicle.search}
          autoComplete="off"
          spellCheck={false}
          autoFocus
        />
        <button type="button" className="vehicle-search-close" aria-label={t.vehicle.close} onClick={close}>
          <Icon name="close" />
        </button>
      </form>
      <div className="vehicle-found">
        {catalog.status === 'error' ? (
          <ErrorState error={catalog.error} onRetry={catalog.retry} />
        ) : (
          <>
            {found.map(({ brand, models }) => (
              <section key={brand} aria-label={brandName(brand)}>
                <h3>{brandName(brand)}</h3>
                <ul>
                  {models.map((model) => (
                    <li key={model}>
                      <button
                        type="button"
                        aria-current={current?.brand === brand && current.model === model ? 'true' : undefined}
                        onClick={() => onChoose({ brand, model })}
                      >
                        {modelName(model)}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {catalog.status === 'loading' && <Loading height={found.length ? 48 : 240} />}
            {catalog.status === 'ready' && found.length === 0 && <p role="status">{t.vehicle.noMatch}</p>}
            {catalog.failed.length > 0 && <p role="status">{fill(t.vehicle.someFailed, { brands: catalog.failed.map(brandName).join(', ') })}</p>}
          </>
        )}
      </div>
    </dialog>
  );
}
