import { useState } from 'react'
import type { PaymentMethod } from '../api/types'
import { CashierSearchForm } from '../components/cashier/CashierSearchForm'
import { ChargeSummaryCard } from '../components/cashier/ChargeSummaryCard'
import { PaymentPanel } from '../components/cashier/PaymentPanel'
import { PaymentReceiptCard } from '../components/cashier/PaymentReceiptCard'
import { ShiftChargesTable } from '../components/cashier/ShiftChargesTable'
import { useToast } from '../components/feedback/toast-context'
import { PageHeader } from '../components/ui/PageHeader'
import { useCashier } from '../hooks/use-cashier'
import { useShiftCharges } from '../hooks/use-shift-charges'
import { formatCurrency } from '../lib/format'

const DEFAULT_SEDE_ID = 1

/**
 * Caja de pagos (HU-06): busca el cobro PENDIENTE por placa, registra el pago
 * en efectivo y refresca los cobros del turno. La composición sigue el mockup:
 * búsqueda, dos columnas (cobro + pago) y tabla de cobros del turno.
 */
export function CashierPage() {
  const notify = useToast()
  const [plate, setPlate] = useState('')
  const cashier = useCashier(DEFAULT_SEDE_ID)
  const shiftCharges = useShiftCharges(DEFAULT_SEDE_ID)

  const handleSearch = async (): Promise<void> => {
    const error = await cashier.search(plate)

    if (error) {
      notify({
        title: 'No se pudo consultar el cobro',
        description: error,
        variant: 'error',
      })
    }
  }

  const handlePay = async (metodo: PaymentMethod): Promise<void> => {
    const outcome = await cashier.pay(metodo)

    if (!outcome.ok) {
      notify({
        title: 'No se pudo registrar el pago',
        description: outcome.error,
        variant: 'error',
      })
      return
    }

    const { receipt } = outcome
    shiftCharges.refresh()
    notify({
      title: receipt.idempotenteReutilizado
        ? 'Pago ya registrado'
        : 'Pago registrado',
      description: `Comprobante #${receipt.pagoId} por ${formatCurrency(receipt.monto)}.`,
      variant: 'success',
    })
  }

  const handleReset = (): void => {
    cashier.reset()
    setPlate('')
  }

  const handleSelectPendingPlate = async (selectedPlate: string): Promise<void> => {
    setPlate(selectedPlate)
    const error = await cashier.search(selectedPlate)

    if (error) {
      notify({
        title: 'No se pudo consultar el cobro',
        description: error,
        variant: 'error',
      })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Caja de pagos"
        description="Cobros pendientes y registro de pagos."
      />

      <CashierSearchForm
        plate={plate}
        onPlateChange={setPlate}
        onSubmit={handleSearch}
        isSearching={cashier.isSearching}
        error={cashier.searchError}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-stretch">
        <ChargeSummaryCard charge={cashier.charge} />

        {cashier.receipt ? (
          <PaymentReceiptCard
            receipt={cashier.receipt}
            onReset={handleReset}
          />
        ) : (
          <PaymentPanel
            key={cashier.charge?.id ?? 'sin-cobro'}
            charge={cashier.charge}
            isPaying={cashier.isPaying}
            error={cashier.paymentError}
            onPay={handlePay}
          />
        )}
      </div>

      <ShiftChargesTable
        charges={shiftCharges.charges}
        totalPaid={shiftCharges.totalPaid}
        isLoading={shiftCharges.isLoading}
        error={shiftCharges.error}
        onSelectPendingPlate={(selectedPlate) => {
          void handleSelectPendingPlate(selectedPlate)
        }}
      />
    </div>
  )
}
