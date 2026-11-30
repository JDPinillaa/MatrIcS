import type {VehicleType} from '../access/access.types';
import {BusinessValidationException} from '../exceptions/business-validation.exception';

/**
 * La capacidad deber ser un entero positivo >=0 y no puede quedar por debajo de los cupos
 * ocupados en este momento
*/


export function assertValidCapacity(
    tipoVehiculo: VehicleType,
    capacidad: number,
    ocupados: number,

): void {
    const label = tipoVehiculo === 'CARRO' ? 'carros' : 'motos';

    if(!Number.isInteger(capacidad)|| capacidad<0){
        throw new BusinessValidationException(`La capacidad de ${label} debe ser un número entero mayor o igual a 0.`,
        'INVALID_AMOUNT_OR_CAPACITY',
        );
    }

    if (capacidad<ocupados){
        throw new BusinessValidationException(`La capacidad de ${label} (${capacidad}) no puede ser menor que los cupos ocupados actualmente (${ocupados}).`,
            'CAPACITY_BELOW_OCCUPIED',   
        );
    }
}