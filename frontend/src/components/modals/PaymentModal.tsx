import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog'
import { Button } from '../ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Badge } from '../ui/badge'
import { Separator } from '../ui/separator'
import { CreditCard, DollarSign, CheckCircle } from 'lucide-react'
import { type MetodoPago } from '../../types/database'

interface CompleteOrderData {
  repuestos: Array<{
    precio_total: number;
  }>;
  costo_mano_obra: number;
  descuento: number;
}

interface PaymentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orderData: CompleteOrderData
  totalAmount: number
  onPaymentComplete: (paymentMethod: MetodoPago) => void
  loading?: boolean
}

export function PaymentModal({
  open,
  onOpenChange,
  orderData,
  totalAmount,
  onPaymentComplete,
  loading = false
}: PaymentModalProps) {
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<MetodoPago | ''>('')

  const handlePaymentMethodSelect = (method: MetodoPago) => {
    setSelectedPaymentMethod(method)
  }

  const handleCompletePayment = () => {
    if (selectedPaymentMethod) {
      console.log('🔄 PaymentModal - Completando pago con método:', selectedPaymentMethod)
      console.log('🔄 PaymentModal - Datos de la orden:', orderData)
      console.log('🔄 PaymentModal - Monto total:', totalAmount)
      onPaymentComplete(selectedPaymentMethod)
    }
  }

  const handleClose = () => {
    if (!loading) {
      setSelectedPaymentMethod('')
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md" zIndex="deep-nested">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-violet-800">
            Método de Pago
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Resumen del monto */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-violet-800">Resumen de Pago</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal Repuestos:</span>
                  <span>S/ {orderData.repuestos.reduce((sum: number, item: { precio_total: number }) => sum + item.precio_total, 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Costo Mano de Obra:</span>
                  <span>S/ {orderData.costo_mano_obra.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Descuento:</span>
                  <span>- S/ {orderData.descuento.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total a Pagar:</span>
                  <span className="text-violet-800">S/ {totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Métodos de pago */}
          <div className="space-y-3">
            <h3 className="font-medium text-gray-700">Seleccionar Método de Pago</h3>
            
            {/* Pago en efectivo */}
            <Card 
              className={`cursor-pointer transition-all ${
                selectedPaymentMethod === 'efectivo' 
                  ? 'ring-2 ring-violet-500 bg-violet-50' 
                  : 'hover:bg-gray-50'
              }`}
              onClick={() => handlePaymentMethodSelect('efectivo')}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <DollarSign className="h-6 w-6 text-green-600" />
                    <div>
                      <p className="font-medium">Pago en Efectivo</p>
                      <p className="text-sm text-gray-500">Pago inmediato en efectivo</p>
                    </div>
                  </div>
                  {selectedPaymentMethod === 'efectivo' && (
                    <CheckCircle className="h-5 w-5 text-violet-600" />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Pago con tarjeta - Deshabilitado */}
            <Card className="opacity-50 cursor-not-allowed">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CreditCard className="h-6 w-6 text-gray-400" />
                    <div>
                      <p className="font-medium text-gray-500">Pago con Tarjeta</p>
                      <p className="text-sm text-gray-400">Próximamente disponible</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    Próximamente
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Botones de acción */}
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={loading}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCompletePayment}
              disabled={loading || !selectedPaymentMethod}
              className="flex-1 bg-violet-600 hover:bg-violet-700"
            >
              {loading ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Procesando...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Completar Pago
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}