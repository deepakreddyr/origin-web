import { Box, Typography } from '@mui/material';
import Image from 'next/image';
import type { SingleDeliveryInstruction } from './data/deliveryInstructions';
import styles from './style.module.css';
import useDeliveryInstructionActions from '@/components/CartPage/hooks/useDeliveryInstructionActions';
import { useDispatch, useSelector } from 'react-redux';
import { updateInstructions } from '@/store/slice/placeOrderDetails';
import { CART_CARD, CART_HEADING } from '../cartStyles';

const DeliveryInstruction = () => {
  const deliveryInstruction = useDeliveryInstructionActions();
  const dispatch = useDispatch();
  const placeOrderDetails = useSelector((state: any) => state.placeOrderDetails);
  const renderDeliveryInstruction = (item: SingleDeliveryInstruction) => {
    const cssRules = {
      containerClassName: `${
        item.isActivated ? styles['delivery-instruction-list-active-item'] : ''
      } ${styles['delivery-instruction-list-item']}
      `
    };

    const handleInstructions = (slug: any, name: any) => {
      deliveryInstruction.onChange(slug)();
      dispatch(updateInstructions(name));
    };

    return (
      <Box
        component="li"
        className={cssRules.containerClassName}
        onClick={() => handleInstructions(item.slug, item.name)}
      >
        <Box component="figure">
          <Image className={styles.img} src={item.image} alt="leave-at-gate" />
        </Box>
        <Typography
          component="span"
          sx={{
            fontFamily: 'SofiaPro',
            fontSize: 12,
            fontWeight: 500,
            color: '#025235',
            display: 'block'
          }}
        >
          {item.name}
        </Typography>
      </Box>
    );
  };

  const renderInstruction = () => {
    return (
      <Box component="ul" className={`delivery-instruction-list ${styles['delivery-instruction-list']}`}>
        {deliveryInstruction.data.map(renderDeliveryInstruction)}
      </Box>
    );
  };
  return (
    <div className={`delivery-instruction ${CART_CARD}`}>
      <h3 className={CART_HEADING}>Delivery Instructions</h3>
      {renderInstruction()}
    </div>
  );
};

export default DeliveryInstruction;
