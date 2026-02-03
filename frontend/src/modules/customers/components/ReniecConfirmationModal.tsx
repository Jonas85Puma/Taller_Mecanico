import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog'
import { Button } from '../../../components/ui/button'
import { Card, CardContent } from '../../../components/ui/card'
import { Badge } from '../../../components/ui/badge'
import { UserCheck, IdCard, MapPin, X } from 'lucide-react'
import type { ReniecResponse } from '@/services/reniecService'

interface ReniecConfirmationModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  reniecData: ReniecResponse
}

export const ReniecConfirmationModal: React.FC<ReniecConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  reniecData
}) => {


  if (!reniecData.data) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-green-600" />
            Datos encontrados en RENIEC
          </DialogTitle>
          <DialogDescription>
            Se encontraron los siguientes datos para el DNI consultado. ¿Desea registrar este cliente?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <IdCard className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">DNI:</span>
                  <Badge variant="outline">{reniecData.data.dni}</Badge>
                </div>

                <div>
                  <span className="font-medium">Nombre completo:</span>
                  <p className="text-lg font-semibold text-primary">
                    {reniecData.data.nombres} {reniecData.data.apellido_paterno} {reniecData.data.apellido_materno}
                  </p>
                </div>



                {reniecData.data.direccion && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Dirección:</span>
                    <span>{reniecData.data.direccion}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            <X className="h-4 w-4 mr-2" />
            Cancelar
          </Button>
          <Button onClick={onConfirm}>
            <UserCheck className="h-4 w-4 mr-2" />
            Registrar en Base de Datos
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}